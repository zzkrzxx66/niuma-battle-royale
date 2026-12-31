import React, { useRef, useEffect } from 'react';
import { touch, registerJoyEl } from '../game/input.js';
import { getG, getState, playerDash, playerSwap, playerFuse, togglePause, castActive } from '../game/core.js';
import { ACTIVES } from '../game/data/actives.js';
import { findRecipe } from '../game/data/weapons.js';

export default function TouchControls() {
  const joyRef = useRef(null);
  useEffect(() => { registerJoyEl(joyRef.current); }, []);

  const G = getG();
  const state = getState();
  const show = touch.using && state === 'playing' && G;
  const pl = G && G.player;
  const hc = G && G.hoverChip;
  const canFuse = show && hc && pl.alive && !pl.weapon.leg && pl.weapon.lvl >= 5 && findRecipe(pl.weapon.id, hc.id);

  const action = fn => ({
    type: 'button',
    onPointerDown: e => { e.preventDefault(); fn(); },
    onClick: e => { if (e.detail === 0) fn(); },
  });

  return (
    <>
      {show && (
        <div id="touch-ui">
          <button className="tbtn" id="btn-pause-m" aria-label="暂停" {...action(togglePause)}>⏸</button>
          {hc && pl.alive && (
            <button className={'tbtn' + (canFuse ? ' fuse' : '')} id="btn-interact-m"
              style={{ display: 'flex' }}
              {...action(() => (canFuse ? playerFuse() : playerSwap()))}>
              {canFuse ? '融合!' : pl.weapon.leg ? '弃传说' : '换枪'}
            </button>
          )}
          {pl && pl.mods.dashCd > 0 && (
            <button className={'tbtn' + (pl.dashT > 0 ? ' cd' : '')} id="btn-dash-m" aria-label="冲刺" disabled={pl.dashT > 0}
              style={{ display: 'flex' }}
              {...action(() => state === 'playing' && playerDash())}>
              {pl.dashT > 0 ? Math.ceil(pl.dashT) + 's' : '冲刺'}
            </button>
          )}
          {pl && pl.active && (
            <button className={'tbtn' + (pl.activeCd > 0 ? ' cd' : '')} id="btn-active-m" aria-label={ACTIVES[pl.active.id].name} disabled={pl.activeCd > 0}
              style={{ display: 'flex' }}
              {...action(() => state === 'playing' && castActive())}>
              {pl.activeCd > 0 ? Math.ceil(pl.activeCd) + 's' : ACTIVES[pl.active.id].name.slice(0, 2)}
            </button>
          )}
        </div>
      )}
      <div id="joy" ref={joyRef}>
        <div className="base" />
        <div className="knob" />
      </div>
    </>
  );
}
