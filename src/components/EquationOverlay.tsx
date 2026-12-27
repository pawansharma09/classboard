import React, { useMemo } from 'react';
import katex from 'katex';
import type { BoardElement, BoardMode, Camera, EquationElement, ThemeMode } from '../types/board';
import { PAGE_DIMENSIONS, resolveBoardColor } from '../constants/palette';

interface EquationOverlayProps {
  elements: BoardElement[];
  camera: Camera;
  viewport: { w: number; h: number };
  theme: ThemeMode;
  mode: BoardMode;
  isPresenting: boolean;
}

const EquationItem: React.FC<{ el: EquationElement; theme: ThemeMode }> = React.memo(({ el, theme }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(el.latex || 'f(x)', {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return el.latex;
    }
  }, [el.latex]);

  const color = resolveBoardColor(el.color, theme);

  return (
    <div
      className="cb-katex absolute flex items-center justify-center overflow-visible"
      style={{
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.width}px`,
        height: `${el.height}px`,
        transform: `rotate(${el.rotation}rad) scale(${el.flipX ? -1 : 1}, ${el.flipY ? -1 : 1})`,
        transformOrigin: 'center center',
        opacity: el.opacity,
        color,
        fontSize: `${el.fontSize}px`,
        lineHeight: 1.15,
        whiteSpace: 'nowrap',
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

export const EquationOverlay: React.FC<EquationOverlayProps> = ({
  elements,
  camera,
  viewport,
  theme,
  mode,
  isPresenting,
}) => {
  const equations = useMemo(
    () => elements.filter((el): el is EquationElement => el.type === 'equation'),
    [elements]
  );

  if (equations.length === 0) return null;

  const pageDims = PAGE_DIMENSIONS[mode];
  const worldTransform = `translate(${viewport.w / 2 + camera.x}px, ${viewport.h / 2 + camera.y}px) scale(${camera.zoom})`;

  const clipStyle: React.CSSProperties | undefined =
    pageDims && isPresenting
      ? {
          position: 'absolute',
          left: `${-pageDims.width / 2}px`,
          top: `${-pageDims.height / 2}px`,
          width: `${pageDims.width}px`,
          height: `${pageDims.height}px`,
          overflow: 'hidden',
        }
      : undefined;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute left-0 top-0"
        style={{
          transform: worldTransform,
          transformOrigin: '0 0',
        }}
      >
        {clipStyle ? (
          <div style={clipStyle}>
            <div
              className="relative"
              style={{
                left: `${pageDims!.width / 2}px`,
                top: `${pageDims!.height / 2}px`,
              }}
            >
              {equations.map((eq) => (
                <EquationItem key={eq.id} el={eq} theme={theme} />
              ))}
            </div>
          </div>
        ) : (
          equations.map((eq) => <EquationItem key={eq.id} el={eq} theme={theme} />)
        )}
      </div>
    </div>
  );
};
