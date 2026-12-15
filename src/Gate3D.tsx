import React, { useLayoutEffect, useRef, useState } from 'react';
import type { GateState, Phase } from './useAccessSimulation';

/** Balok 3D: (x, y, z) adalah titik tengah. y positif = ke bawah. */
function Box({ w, h, d, x = 0, y = 0, z = 0, cls }: { w: number; h: number; d: number; x?: number; y?: number; z?: number; cls: string }) {
  const face = (fw: number, fh: number, transform: string, name: string) => (
    <i className={'face ' + name} style={{ width: fw, height: fh, left: -fw / 2, top: -fh / 2, transform }} />
  );
  return (
    <div className={'box ' + cls} style={{ transform: `translate3d(${x}px,${y}px,${z}px)` }}>
      {face(w, h, `translateZ(${d / 2}px)`, 'front')}
      {face(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, 'back')}
      {face(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, 'right')}
      {face(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, 'left')}
      {face(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, 'top')}
      {face(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, 'bottom')}
    </div>
  );
}

const W = 640, H = 524;

export function Gate3D({ gate, phase }: { gate: GateState; phase: Phase }) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = host.current!;
    const fit = () => setScale(Math.min(1.12, el.clientWidth / W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const green = gate === 'opening' || gate === 'open';
  const amber = phase === 'scanning' || phase === 'verifying' || phase === 'matching';
  const reader = green ? 'SILAKAN MASUK' : phase === 'denied' ? 'DITOLAK' : amber ? 'MEMERIKSA' : phase === 'await_plate' ? 'PINDAI PLAT' : 'TEMPEL KARTU';
  const label = { closed: 'Palang tertutup', opening: 'Palang sedang terbuka', open: 'Palang terbuka', closing: 'Palang sedang menutup' }[gate];

  return (
    <div ref={host} className="stage" style={{ height: H * scale }} role="img" aria-label={label}
      data-gate={gate} data-lamp={green ? 'green' : 'red'} data-phase={phase}>
      <div className="viewport" style={{ width: W, height: H, transform: `translateX(-50%) scale(${scale})` }}>
        <div className="world">
          <div className="floor">
            <div className="lane" />
            <div className="stopline" />
            <div className="floorword">GERBANG A</div>
            <div className="pool" />
          </div>
          <div className="armshadow" />

          {/* Pulau beton + kabinet motor */}
          <Box cls="island" w={130} h={18} d={120} x={-196} y={-9} />
          <Box cls="cabinet" w={70} h={132} d={64} x={-196} y={-84} />
          <Box cls="band" w={72} h={10} d={66} x={-196} y={-50} />
          <Box cls="cap" w={80} h={14} d={74} x={-196} y={-157} />
          <Box cls="mast" w={8} h={40} d={8} x={-236} y={-184} />
          <Box cls="lamphead" w={58} h={28} d={22} x={-248} y={-216} />
          <div className="lamp red" style={{ transform: 'translate3d(-261px,-216px,12px)' }} />
          <div className="lamp green" style={{ transform: 'translate3d(-235px,-216px,12px)' }} />

          {/* Lengan palang berporos di (-196, -122) */}
          <div className="pivot">
            <div className="arm">
              <Box cls="counter" w={48} h={30} d={22} x={-38} />
              <Box cls="pole" w={312} h={18} d={12} x={156} />
              <Box cls="tip" w={12} h={22} d={16} x={316} />
              <i className="reflector" style={{ transform: 'translate3d(319px,-4px,10px)' }} />
            </div>
            <div className="hub" />
          </div>

          {/* Tiang penumpu ujung */}
          <Box cls="island" w={52} h={12} d={52} x={114} y={-6} />
          <Box cls="rest" w={14} h={96} d={14} x={114} y={-60} />
          <Box cls="cradle" w={30} h={8} d={30} x={114} y={-109} />

          {/* Pilar pembaca NFC */}
          <Box cls="rest" w={14} h={70} d={14} x={-52} y={-35} z={128} />
          <Box cls="nfcbox" w={74} h={62} d={22} x={-52} y={-101} z={128} />
          <div className="screen" style={{ transform: 'translate3d(-52px,-101px,140px)' }}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 8.5a5 5 0 0 1 0 7M10 6a9 9 0 0 1 0 12M14 3.5a13 13 0 0 1 0 17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>{reader}</span>
          </div>
        </div>
      </div>
      <span className="stage-tag">{label}</span>
    </div>
  );
}
