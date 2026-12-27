import type { BoardDocument, Camera, LaserTrailPoint } from '../types/board';

export type LiveRole = 'none' | 'host' | 'guest';

export type ReactionKind = 'clap' | 'thumbs' | 'confused' | 'bulb';

export interface LiveParticipant {
  peerId: string;
  name: string;
  color: string;
  isHost: boolean;
  handRaised: boolean;
  canDraw: boolean;
  cursor?: { x: number; y: number; pageId: string; updatedAt: number };
}

export interface LiveChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  sentAt: number;
}

export interface LivePollOption {
  id: string;
  label: string;
  votes: string[]; // peerIds
}

export interface LivePoll {
  id: string;
  question: string;
  options: LivePollOption[];
  active: boolean;
  createdAt: number;
}

export interface FloatingReaction {
  id: string;
  kind: ReactionKind;
  senderName: string;
  leftPct: number;
  createdAt: number;
}

export type LiveMessage =
  | { type: 'HELLO'; name: string; color: string }
  | {
      type: 'SYNC_FULL';
      doc: BoardDocument;
      followMe: boolean;
      everyoneCanDraw: boolean;
      participants: LiveParticipant[];
      chat: LiveChatMessage[];
      poll: LivePoll | null;
      hostCamera?: Camera;
    }
  | { type: 'PARTICIPANTS'; participants: LiveParticipant[] }
  | { type: 'DOC_UPDATE'; doc: BoardDocument; senderId: string }
  | { type: 'CAMERA_SYNC'; pageId: string; camera: Camera }
  | { type: 'SETTINGS'; followMe: boolean; everyoneCanDraw: boolean }
  | { type: 'CURSOR'; peerId: string; name: string; color: string; x: number; y: number; pageId: string }
  | { type: 'LASER'; points: LaserTrailPoint[] }
  | { type: 'RAISE_HAND'; peerId: string; raised: boolean }
  | { type: 'ALLOW_DRAW'; peerId: string; allowed: boolean }
  | { type: 'REACTION'; id: string; kind: ReactionKind; senderName: string }
  | { type: 'CHAT'; message: LiveChatMessage }
  | { type: 'POLL_STATE'; poll: LivePoll | null }
  | { type: 'POLL_VOTE'; pollId: string; optionId: string; peerId: string }
  | { type: 'HOST_ENDED' };

export const PARTICIPANT_COLORS = [
  '#2563eb',
  '#16a34a',
  '#db2777',
  '#ea580c',
  '#7c3aed',
  '#0891b2',
  '#ca8a04',
  '#dc2626',
];

export const REACTION_EMOJI: Record<ReactionKind, string> = {
  clap: '👏',
  thumbs: '👍',
  confused: '🤔',
  bulb: '💡',
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function roomCodeToPeerId(code: string): string {
  return `classboard-room-${code.toUpperCase().replace(/[^A-Z0-9]/g, '')}`;
}
