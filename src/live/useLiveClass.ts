import { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { type DataConnection } from 'peerjs';
import type { BoardDocument, Camera, LaserTrailPoint } from '../types/board';
import { createId } from '../utils/id';
import {
  PARTICIPANT_COLORS,
  generateRoomCode,
  roomCodeToPeerId,
  type FloatingReaction,
  type LiveChatMessage,
  type LiveMessage,
  type LiveParticipant,
  type LivePoll,
  type LiveRole,
  type ReactionKind,
} from './types';

interface UseLiveClassOptions {
  doc: BoardDocument;
  camera: Camera;
  onRemoteDoc: (doc: BoardDocument) => void;
  onRemoteCamera: (pageId: string, camera: Camera) => void;
  onRemoteLaser?: (points: LaserTrailPoint[]) => void;
  onNotify: (msg: string) => void;
}

export function useLiveClass({
  doc,
  camera,
  onRemoteDoc,
  onRemoteCamera,
  onRemoteLaser,
  onNotify,
}: UseLiveClassOptions) {
  const [role, setRole] = useState<LiveRole>('none');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [myName, setMyName] = useState('Teacher');
  const [myPeerId, setMyPeerId] = useState('');
  const [participants, setParticipants] = useState<LiveParticipant[]>([]);
  const [followMe, setFollowMe] = useState(false);
  const [everyoneCanDraw, setEveryoneCanDraw] = useState(true);
  const [chat, setChat] = useState<LiveChatMessage[]>([]);
  const [poll, setPoll] = useState<LivePoll | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  const peerRef = useRef<Peer | null>(null);
  const connsRef = useRef<Map<string, DataConnection>>(new Map());
  const hostConnRef = useRef<DataConnection | null>(null);
  const roleRef = useRef<LiveRole>('none');
  const docRef = useRef(doc);
  const cameraRef = useRef(camera);
  const followMeRef = useRef(followMe);
  const everyoneDrawRef = useRef(everyoneCanDraw);
  const participantsRef = useRef(participants);
  const chatRef = useRef(chat);
  const pollRef = useRef(poll);
  const suppressingSyncRef = useRef(false);
  const lastCursorSentRef = useRef(0);
  const lastCamSentRef = useRef(0);

  roleRef.current = role;
  docRef.current = doc;
  cameraRef.current = camera;
  followMeRef.current = followMe;
  everyoneDrawRef.current = everyoneCanDraw;
  participantsRef.current = participants;
  chatRef.current = chat;
  pollRef.current = poll;

  const pushReaction = useCallback((id: string, kind: ReactionKind, senderName: string) => {
    const item: FloatingReaction = {
      id,
      kind,
      senderName,
      leftPct: 16 + Math.random() * 68,
      createdAt: Date.now(),
    };
    setReactions((prev) => [...prev.slice(-18), item]);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2600);
  }, []);

  const broadcastFromHost = useCallback((msg: LiveMessage, excludePeerId?: string) => {
    connsRef.current.forEach((conn, id) => {
      if (id === excludePeerId || !conn.open) return;
      try {
        conn.send(msg);
      } catch {
        // ignore transient closed channel
      }
    });
  }, []);

  const sendToHost = useCallback((msg: LiveMessage) => {
    if (hostConnRef.current?.open) {
      try {
        hostConnRef.current.send(msg);
      } catch {
        // ignore
      }
    }
  }, []);

  const cleanup = useCallback(() => {
    connsRef.current.forEach((c) => {
      try { c.close(); } catch { /* ignore */ }
    });
    connsRef.current.clear();
    if (hostConnRef.current) {
      try { hostConnRef.current.close(); } catch { /* ignore */ }
      hostConnRef.current = null;
    }
    if (peerRef.current) {
      try { peerRef.current.destroy(); } catch { /* ignore */ }
      peerRef.current = null;
    }
    setRole('none');
    setStatus('idle');
    setRoomCode('');
    setParticipants([]);
    setChat([]);
    setPoll(null);
    setErrorMsg(null);
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const handleHostIncoming = useCallback(
    (conn: DataConnection, raw: unknown) => {
      const msg = raw as LiveMessage;
      if (!msg || typeof msg !== 'object') return;
      const fromId = conn.peer;

      if (msg.type === 'HELLO') {
        const idx = participantsRef.current.length;
        const joined: LiveParticipant = {
          peerId: fromId,
          name: msg.name.slice(0, 28) || 'Student',
          color: msg.color || PARTICIPANT_COLORS[idx % PARTICIPANT_COLORS.length],
          isHost: false,
          handRaised: false,
          canDraw: everyoneDrawRef.current,
        };
        const nextList = [...participantsRef.current.filter((p) => p.peerId !== fromId), joined];
        participantsRef.current = nextList;
        setParticipants(nextList);

        // Send full snapshot to new student
        conn.send({
          type: 'SYNC_FULL',
          doc: docRef.current,
          followMe: followMeRef.current,
          everyoneCanDraw: everyoneDrawRef.current,
          participants: nextList,
          chat: chatRef.current,
          poll: pollRef.current,
          hostCamera: followMeRef.current ? cameraRef.current : undefined,
        } satisfies LiveMessage);

        broadcastFromHost({ type: 'PARTICIPANTS', participants: nextList }, fromId);
        onNotify(`${joined.name} joined the class`);
        return;
      }

      if (msg.type === 'DOC_UPDATE') {
        const sender = participantsRef.current.find((p) => p.peerId === fromId);
        if (!everyoneDrawRef.current && !sender?.canDraw) return;
        suppressingSyncRef.current = true;
        onRemoteDoc(msg.doc);
        window.setTimeout(() => { suppressingSyncRef.current = false; }, 120);
        broadcastFromHost(msg, fromId);
        return;
      }

      if (msg.type === 'CURSOR') {
        setParticipants((prev) =>
          prev.map((p) =>
            p.peerId === fromId
              ? { ...p, cursor: { x: msg.x, y: msg.y, pageId: msg.pageId, updatedAt: Date.now() } }
              : p
          )
        );
        broadcastFromHost(msg, fromId);
        return;
      }

      if (msg.type === 'LASER') {
        onRemoteLaser?.(msg.points);
        broadcastFromHost(msg, fromId);
        return;
      }

      if (msg.type === 'RAISE_HAND') {
        const next = participantsRef.current.map((p) =>
          p.peerId === fromId ? { ...p, handRaised: msg.raised } : p
        );
        setParticipants(next);
        broadcastFromHost({ type: 'PARTICIPANTS', participants: next });
        if (msg.raised) {
          const student = next.find((p) => p.peerId === fromId);
          if (student) onNotify(`${student.name} raised their hand`);
        }
        return;
      }

      if (msg.type === 'REACTION') {
        pushReaction(msg.id, msg.kind, msg.senderName);
        broadcastFromHost(msg, fromId);
        return;
      }

      if (msg.type === 'CHAT') {
        setChat((prev) => [...prev.slice(-99), msg.message]);
        broadcastFromHost(msg, fromId);
        return;
      }

      if (msg.type === 'POLL_VOTE' && pollRef.current?.id === msg.pollId && pollRef.current.active) {
        const updated: LivePoll = {
          ...pollRef.current,
          options: pollRef.current.options.map((opt) => ({
            ...opt,
            votes:
              opt.id === msg.optionId
                ? Array.from(new Set([...opt.votes, fromId]))
                : opt.votes.filter((v) => v !== fromId),
          })),
        };
        setPoll(updated);
        broadcastFromHost({ type: 'POLL_STATE', poll: updated });
      }
    },
    [broadcastFromHost, onNotify, onRemoteDoc, onRemoteLaser, pushReaction]
  );

  const startHostSession = useCallback(
    (displayName: string) => {
      cleanup();
      const code = generateRoomCode();
      const hostPeerId = roomCodeToPeerId(code);
      setRole('host');
      setStatus('connecting');
      setRoomCode(code);
      setMyName(displayName.trim() || 'Teacher');
      setMyPeerId(hostPeerId);
      setErrorMsg(null);

      try {
        const peer = new Peer(hostPeerId);
        peerRef.current = peer;

        peer.on('open', (id) => {
          setMyPeerId(id);
          setStatus('live');
          const hostMe: LiveParticipant = {
            peerId: id,
            name: displayName.trim() || 'Teacher',
            color: '#e5b769',
            isHost: true,
            handRaised: false,
            canDraw: true,
          };
          setParticipants([hostMe]);
          onNotify(`Live class ready — Code ${code}`);
        });

        peer.on('connection', (conn) => {
          connsRef.current.set(conn.peer, conn);
          conn.on('data', (data) => handleHostIncoming(conn, data));
          conn.on('close', () => {
            connsRef.current.delete(conn.peer);
            setParticipants((prev) => {
              const next = prev.filter((p) => p.peerId !== conn.peer);
              broadcastFromHost({ type: 'PARTICIPANTS', participants: next });
              return next;
            });
          });
        });

        peer.on('error', (err) => {
          if (err.type === 'unavailable-id') {
            startHostSession(displayName);
            return;
          }
          setErrorMsg('Could not start live room right now. Please try again.');
          setStatus('error');
        });
      } catch {
        setErrorMsg('Live class connection is unavailable.');
        setStatus('error');
      }
    },
    [cleanup, handleHostIncoming, broadcastFromHost, onNotify]
  );

  const joinSession = useCallback(
    (rawCode: string, displayName: string) => {
      cleanup();
      const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (code.length < 4) {
        setErrorMsg('Please enter the 6-character Room Code.');
        setStatus('error');
        return;
      }

      const name = displayName.trim() || 'Student';
      const color = PARTICIPANT_COLORS[Math.floor(Math.random() * PARTICIPANT_COLORS.length)];
      setRole('guest');
      setStatus('connecting');
      setRoomCode(code);
      setMyName(name);
      setErrorMsg(null);

      try {
        const peer = new Peer();
        peerRef.current = peer;

        peer.on('open', (id) => {
          setMyPeerId(id);
          const conn = peer.connect(roomCodeToPeerId(code), { reliable: true });
          hostConnRef.current = conn;

          conn.on('open', () => {
            setStatus('live');
            conn.send({ type: 'HELLO', name, color } satisfies LiveMessage);
            onNotify(`Joined room ${code}`);
          });

          conn.on('data', (raw) => {
            const msg = raw as LiveMessage;
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'SYNC_FULL') {
              suppressingSyncRef.current = true;
              onRemoteDoc(msg.doc);
              window.setTimeout(() => { suppressingSyncRef.current = false; }, 120);
              setFollowMe(msg.followMe);
              setEveryoneCanDraw(msg.everyoneCanDraw);
              setParticipants(msg.participants);
              setChat(msg.chat);
              setPoll(msg.poll);
              if (msg.followMe && msg.hostCamera) {
                onRemoteCamera(msg.doc.activePageId, msg.hostCamera);
              }
            } else if (msg.type === 'PARTICIPANTS') {
              setParticipants(msg.participants);
            } else if (msg.type === 'DOC_UPDATE') {
              suppressingSyncRef.current = true;
              onRemoteDoc(msg.doc);
              window.setTimeout(() => { suppressingSyncRef.current = false; }, 120);
            } else if (msg.type === 'CAMERA_SYNC') {
              onRemoteCamera(msg.pageId, msg.camera);
            } else if (msg.type === 'SETTINGS') {
              setFollowMe(msg.followMe);
              setEveryoneCanDraw(msg.everyoneCanDraw);
            } else if (msg.type === 'CURSOR') {
              setParticipants((prev) =>
                prev.map((p) =>
                  p.peerId === msg.peerId
                    ? { ...p, cursor: { x: msg.x, y: msg.y, pageId: msg.pageId, updatedAt: Date.now() } }
                    : p
                )
              );
            } else if (msg.type === 'LASER') {
              onRemoteLaser?.(msg.points);
            } else if (msg.type === 'REACTION') {
              pushReaction(msg.id, msg.kind, msg.senderName);
            } else if (msg.type === 'CHAT') {
              setChat((prev) => [...prev.slice(-99), msg.message]);
            } else if (msg.type === 'POLL_STATE') {
              setPoll(msg.poll);
            } else if (msg.type === 'HOST_ENDED') {
              onNotify('The teacher ended the live class.');
              cleanup();
            }
          });

          conn.on('close', () => {
            onNotify('Disconnected from live class.');
            cleanup();
          });
        });

        peer.on('error', () => {
          setErrorMsg('Room not found or unavailable. Double-check the Room Code.');
          setStatus('error');
        });
      } catch {
        setErrorMsg('Could not join live class.');
        setStatus('error');
      }
    },
    [cleanup, onNotify, onRemoteCamera, onRemoteDoc, onRemoteLaser, pushReaction]
  );

  const leaveSession = useCallback(() => {
    if (roleRef.current === 'host') {
      broadcastFromHost({ type: 'HOST_ENDED' });
    }
    cleanup();
    onNotify('Left live class');
  }, [broadcastFromHost, cleanup, onNotify]);

  // Automatically sync board edits when connected (debounced slightly for smooth 60fps ink!)
  const docSyncTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (status !== 'live' || suppressingSyncRef.current) return;
    const me = participantsRef.current.find((p) => p.peerId === myPeerId);
    const allowed = role === 'host' || everyoneCanDraw || Boolean(me?.canDraw);
    if (!allowed) return;

    if (docSyncTimerRef.current) clearTimeout(docSyncTimerRef.current);
    docSyncTimerRef.current = window.setTimeout(() => {
      const msg: LiveMessage = { type: 'DOC_UPDATE', doc, senderId: myPeerId };
      if (roleRef.current === 'host') broadcastFromHost(msg);
      else sendToHost(msg);
    }, 90);
    return () => {
      if (docSyncTimerRef.current) clearTimeout(docSyncTimerRef.current);
    };
  }, [doc, status, role, myPeerId, everyoneCanDraw, broadcastFromHost, sendToHost]);

  // Host "Follow Me" camera & slide sync
  useEffect(() => {
    if (status !== 'live' || role !== 'host' || !followMe) return;
    const now = performance.now();
    if (now - lastCamSentRef.current < 80) return;
    lastCamSentRef.current = now;
    broadcastFromHost({ type: 'CAMERA_SYNC', pageId: doc.activePageId, camera });
  }, [camera, doc.activePageId, followMe, role, status, broadcastFromHost]);

  const sendCursor = useCallback(
    (worldX: number, worldY: number) => {
      if (status !== 'live') return;
      const now = performance.now();
      if (now - lastCursorSentRef.current < 55) return;
      lastCursorSentRef.current = now;
      const me = participantsRef.current.find((p) => p.peerId === myPeerId);
      const msg: LiveMessage = {
        type: 'CURSOR',
        peerId: myPeerId,
        name: myName,
        color: me?.color || '#2563eb',
        x: worldX,
        y: worldY,
        pageId: docRef.current.activePageId,
      };
      if (roleRef.current === 'host') broadcastFromHost(msg);
      else sendToHost(msg);
    },
    [status, myPeerId, myName, broadcastFromHost, sendToHost]
  );

  const sendLaser = useCallback(
    (points: LaserTrailPoint[]) => {
      if (status !== 'live' || points.length === 0) return;
      const msg: LiveMessage = { type: 'LASER', points: points.slice(-6) };
      if (roleRef.current === 'host') broadcastFromHost(msg);
      else sendToHost(msg);
    },
    [status, broadcastFromHost, sendToHost]
  );

  const toggleFollowMe = useCallback(() => {
    if (role !== 'host') return;
    const next = !followMeRef.current;
    setFollowMe(next);
    broadcastFromHost({ type: 'SETTINGS', followMe: next, everyoneCanDraw: everyoneDrawRef.current });
    if (next) {
      broadcastFromHost({ type: 'CAMERA_SYNC', pageId: docRef.current.activePageId, camera: cameraRef.current });
    }
  }, [role, broadcastFromHost]);

  const toggleEveryoneCanDraw = useCallback(() => {
    if (role !== 'host') return;
    const next = !everyoneDrawRef.current;
    setEveryoneCanDraw(next);
    const updatedParticipants = participantsRef.current.map((p) =>
      p.isHost ? p : { ...p, canDraw: next }
    );
    setParticipants(updatedParticipants);
    broadcastFromHost({ type: 'SETTINGS', followMe: followMeRef.current, everyoneCanDraw: next });
    broadcastFromHost({ type: 'PARTICIPANTS', participants: updatedParticipants });
  }, [role, broadcastFromHost]);

  const setStudentCanDraw = useCallback(
    (peerId: string, allowed: boolean) => {
      if (role !== 'host') return;
      const next = participantsRef.current.map((p) =>
        p.peerId === peerId ? { ...p, canDraw: allowed, handRaised: allowed ? false : p.handRaised } : p
      );
      setParticipants(next);
      broadcastFromHost({ type: 'PARTICIPANTS', participants: next });
    },
    [role, broadcastFromHost]
  );

  const dismissHand = useCallback(
    (peerId: string) => {
      if (role !== 'host') return;
      const next = participantsRef.current.map((p) =>
        p.peerId === peerId ? { ...p, handRaised: false } : p
      );
      setParticipants(next);
      broadcastFromHost({ type: 'PARTICIPANTS', participants: next });
    },
    [role, broadcastFromHost]
  );

  const toggleMyHand = useCallback(() => {
    if (role !== 'guest') return;
    const me = participantsRef.current.find((p) => p.peerId === myPeerId);
    const nextRaised = !me?.handRaised;
    setParticipants((prev) =>
      prev.map((p) => (p.peerId === myPeerId ? { ...p, handRaised: nextRaised } : p))
    );
    sendToHost({ type: 'RAISE_HAND', peerId: myPeerId, raised: nextRaised });
  }, [role, myPeerId, sendToHost]);

  const sendReaction = useCallback(
    (kind: ReactionKind) => {
      if (status !== 'live') return;
      const id = createId('rx');
      pushReaction(id, kind, myName);
      const msg: LiveMessage = { type: 'REACTION', id, kind, senderName: myName };
      if (roleRef.current === 'host') broadcastFromHost(msg);
      else sendToHost(msg);
    },
    [status, myName, pushReaction, broadcastFromHost, sendToHost]
  );

  const sendChat = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean || status !== 'live') return;
      const me = participantsRef.current.find((p) => p.peerId === myPeerId);
      const message: LiveChatMessage = {
        id: createId('msg'),
        senderId: myPeerId,
        senderName: myName,
        senderColor: me?.color || '#2563eb',
        text: clean,
        sentAt: Date.now(),
      };
      setChat((prev) => [...prev.slice(-99), message]);
      const msg: LiveMessage = { type: 'CHAT', message };
      if (roleRef.current === 'host') broadcastFromHost(msg);
      else sendToHost(msg);
    },
    [status, myPeerId, myName, broadcastFromHost, sendToHost]
  );

  const launchPoll = useCallback(
    (question: string, options: string[]) => {
      if (role !== 'host') return;
      const next: LivePoll = {
        id: createId('poll'),
        question: question.trim() || 'Quick Check',
        options: options
          .map((lbl, i) => ({ id: String(i), label: lbl.trim(), votes: [] }))
          .filter((o) => o.label.length > 0),
        active: true,
        createdAt: Date.now(),
      };
      if (next.options.length < 2) return;
      setPoll(next);
      broadcastFromHost({ type: 'POLL_STATE', poll: next });
    },
    [role, broadcastFromHost]
  );

  const closePoll = useCallback(() => {
    if (role !== 'host' || !pollRef.current) return;
    const closed = { ...pollRef.current, active: false };
    setPoll(closed);
    broadcastFromHost({ type: 'POLL_STATE', poll: closed });
  }, [role, broadcastFromHost]);

  const clearPoll = useCallback(() => {
    if (role !== 'host') return;
    setPoll(null);
    broadcastFromHost({ type: 'POLL_STATE', poll: null });
  }, [role, broadcastFromHost]);

  const votePoll = useCallback(
    (optionId: string) => {
      if (!pollRef.current || !pollRef.current.active) return;
      if (roleRef.current === 'host') {
        const updated: LivePoll = {
          ...pollRef.current,
          options: pollRef.current.options.map((opt) => ({
            ...opt,
            votes:
              opt.id === optionId
                ? Array.from(new Set([...opt.votes, myPeerId]))
                : opt.votes.filter((v) => v !== myPeerId),
          })),
        };
        setPoll(updated);
        broadcastFromHost({ type: 'POLL_STATE', poll: updated });
      } else {
        sendToHost({ type: 'POLL_VOTE', pollId: pollRef.current.id, optionId, peerId: myPeerId });
      }
    },
    [myPeerId, broadcastFromHost, sendToHost]
  );

  const myParticipant = participants.find((p) => p.peerId === myPeerId);
  const canIDraw = role === 'none' || role === 'host' || everyoneCanDraw || Boolean(myParticipant?.canDraw);

  return {
    role,
    status,
    errorMsg,
    roomCode,
    myName,
    myPeerId,
    participants,
    followMe,
    everyoneCanDraw,
    canIDraw,
    myHandRaised: Boolean(myParticipant?.handRaised),
    chat,
    poll,
    reactions,
    startHostSession,
    joinSession,
    leaveSession,
    sendCursor,
    sendLaser,
    toggleFollowMe,
    toggleEveryoneCanDraw,
    setStudentCanDraw,
    dismissHand,
    toggleMyHand,
    sendReaction,
    sendChat,
    launchPoll,
    closePoll,
    clearPoll,
    votePoll,
  };
}
