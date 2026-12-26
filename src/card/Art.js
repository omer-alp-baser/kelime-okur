// Kart süslemeleri: tamamı uygulama için çizilmiş basit vektör şekilleri
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const W = 360;
const SKY = {
  day: ['#BFE3F5', '#FDF1E6'],
  dusk: ['#F7B7A3', '#FFE7C2'],
  night: ['#111A3A', '#3B3A66'],
};
// Aynı kart her çizimde aynı görünsün diye rastgele yerine sabit dizi
const spots = (n, seed = 1) => Array.from({ length: n }, (_, i) => [((i * 97 + seed * 53) % 101) / 101, ((i * 61 + seed * 29) % 89) / 89]);

const Blossom = ({ x, y, r, fill = '#F6A9BE', heart = '#D9577A' }) => (
  <G transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => <Ellipse key={a} cx="0" cy={-r * 0.62} rx={r * 0.45} ry={r * 0.62} fill={fill} transform={`rotate(${a})`} />)}
    <Circle r={r * 0.24} fill={heart} />
  </G>
);
const Rose = ({ x, y, r, fill = '#C9485B' }) => (
  <G transform={`translate(${x} ${y})`}>
    <Ellipse cx={-r} cy={r * 0.5} rx={r * 0.8} ry={r * 0.4} fill="#4E7F4A" transform={`rotate(25 ${-r} ${r * 0.5})`} />
    <Ellipse cx={r} cy={r * 0.6} rx={r * 0.8} ry={r * 0.4} fill="#5F9457" transform={`rotate(-25 ${r} ${r * 0.6})`} />
    <Circle r={r} fill={fill} />
    <Path d={`M ${-r * 0.55} 0 a ${r * 0.55} ${r * 0.55} 0 1 1 ${r * 0.55} ${r * 0.55} a ${r * 0.35} ${r * 0.35} 0 1 1 0 ${-r * 0.7} a ${r * 0.18} ${r * 0.18} 0 1 1 0 ${r * 0.36}`} stroke="#8E2B3C" strokeWidth={r * 0.12} fill="none" />
  </G>
);

function Scene({ scene, time, H }) {
  const night = time === 'night';
  const [top, bottom] = SKY[time] || SKY.day;
  const sun = night ? '#F4F1DC' : time === 'dusk' ? '#F0654A' : '#FFD36B';
  const base = H * 0.8;
  return (
    <G>
      <Defs>
        <LinearGradient id={`sky-${time}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={top} /><Stop offset="1" stopColor={bottom} /></LinearGradient>
      </Defs>
      <Rect width={W} height={H} fill={`url(#sky-${time})`} />
      {night && spots(40).map(([a, b], i) => <Circle key={i} cx={a * W} cy={b * H * 0.6} r={i % 3 ? 0.9 : 1.6} fill="#FFF" opacity="0.8" />)}
      {scene === 'fuji' && (
        <G>
          <Circle cx={285} cy={base - 120} r={30} fill={night ? sun : '#E8564A'} />
          <Path d={`M -20 ${H} L 140 ${base - 95} Q 180 ${base - 112} 220 ${base - 95} L 380 ${H} Z`} fill={night ? '#2D3463' : '#6E86B8'} />
          <Path d={`M 140 ${base - 95} Q 180 ${base - 112} 220 ${base - 95} L 252 ${base - 52} L 228 ${base - 62} L 206 ${base - 45} L 184 ${base - 66} L 160 ${base - 47} L 138 ${base - 63} L 108 ${base - 52} Z`} fill="#FBFBFF" />
          <Path d={`M 0 ${H - 40} Q 90 ${H - 75} 180 ${H - 40} T 360 ${H - 45} V ${H} H 0 Z`} fill={night ? '#1C2547' : '#8FB58A'} />
          <Path d="M -5 20 Q 70 45 115 40 Q 150 36 175 62 M 70 42 Q 85 75 75 100" stroke="#6B4636" strokeWidth="6" strokeLinecap="round" fill="none" />
          {[[20, 28, 15], [52, 48, 12], [90, 36, 16], [125, 45, 11], [172, 63, 14], [76, 98, 12], [40, 14, 10], [105, 62, 9], [150, 30, 8]].map(([x, y, r]) => <Blossom key={`${x}-${y}`} x={x} y={y} r={r} />)}
          {spots(12, 3).map(([a, b], i) => <Ellipse key={i} cx={a * W} cy={b * H} rx="4" ry="2.5" fill="#F6A9BE" opacity="0.85" transform={`rotate(${i * 40} ${a * W} ${b * H})`} />)}
        </G>
      )}
      {scene === 'rose' && (
        <G>
          <Circle cx={300} cy={55} r={24} fill={sun} />
          <Path d={`M 0 ${base - 10} Q 100 ${base - 70} 200 ${base - 15} T 360 ${base - 30} V ${H} H 0 Z`} fill={night ? '#24403A' : '#9CC79A'} />
          <Path d={`M 0 ${base + 30} Q 130 ${base - 10} 240 ${base + 30} T 360 ${base + 20} V ${H} H 0 Z`} fill={night ? '#1A302B' : '#6FA871'} />
          {[[30, H - 34, 20], [75, H - 18, 15], [330, H - 40, 21], [285, H - 17, 14], [118, H - 8, 11], [245, H - 6, 11]].map(([x, y, r], i) => <Rose key={x} x={x} y={y} r={r} fill={i % 2 ? '#E58A9C' : '#C9485B'} />)}
          <Rose x={24} y={26} r={14} /><Rose x={58} y={14} r={9} fill="#E58A9C" />
        </G>
      )}
      {scene === 'alps' && (
        <G>
          <Circle cx={62} cy={62} r={22} fill={sun} />
          {[[-40, 90, 150, '#8A9BB0'], [90, 130, 170, '#6D819A'], [220, 100, 160, '#8A9BB0']].map(([x, h, half, c]) => (
            <G key={x}>
              <Path d={`M ${x} ${base + 20} L ${x + half / 2 + 25} ${base - h} L ${x + half + 50} ${base + 20} Z`} fill={night ? '#3A466A' : c} />
              <Path d={`M ${x + half / 2 + 25} ${base - h} l 22 ${h * 0.24} l -13 -5 l -9 11 l -10 -11 l -13 6 Z`} fill="#F8FAFF" />
            </G>
          ))}
          <Path d={`M 0 ${base + 5} Q 180 ${base - 22} 360 ${base + 5} V ${H} H 0 Z`} fill={night ? '#173126' : '#5E9B63'} />
          {[18, 42, 66, 296, 322, 345].map((x, i) => (
            <Path key={x} d={`M ${x} ${base - 28 - (i % 2) * 12} l 14 26 h -7 l 11 22 h -36 l 11 -22 h -7 Z`} fill={night ? '#0D231B' : '#2F6B45'} />
          ))}
          {spots(14, 5).map(([a, b], i) => <Blossom key={i} x={a * W} y={H - 6 - b * 38} r={6} fill="#4F74D9" heart="#23388A" />)}
        </G>
      )}
      {scene === 'lavender' && (
        <G>
          <Circle cx={180} cy={base - 45} r={34} fill={sun} />
          <Path d={`M 0 ${base - 30} Q 90 ${base - 55} 180 ${base - 35} T 360 ${base - 40} V ${H} H 0 Z`} fill={night ? '#2B2752' : '#A9A0C9'} />
          <Rect y={base - 22} width={W} height={H - base + 22} fill={night ? '#1E2A33' : '#7E9B6A'} />
          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => (
            <G key={k}>
              <Path d={`M ${180 + k * 7} ${base - 22} L ${180 + k * 62 - 22} ${H} L ${180 + k * 62 + 22} ${H} Z`} fill={night ? '#4C3D87' : '#8B6BC0'} />
              {[0.35, 0.55, 0.75, 0.93].map((f) => <Circle key={f} cx={180 + k * (7 + 55 * f)} cy={base - 22 + (H - base + 22) * f} r={2 + 5 * f} fill={night ? '#6C58AE' : '#A987D8'} />)}
            </G>
          ))}
          {[[18, 10], [34, 22], [342, 12], [326, 26]].map(([x, y]) => (
            <G key={x}>
              <Path d={`M ${x} ${y + 62} L ${x} ${y + 20}`} stroke="#6E8F5A" strokeWidth="2" />
              {[0, 1, 2, 3, 4].map((i) => <Ellipse key={i} cx={x + (i % 2 ? 4 : -4)} cy={y + i * 8} rx="4" ry="6" fill="#9472CC" />)}
            </G>
          ))}
        </G>
      )}
      {scene === 'sea' && (
        <G>
          <Circle cx={290} cy={base - 100} r={30} fill={sun} />
          <Rect y={base - 40} width={W} height={H - base + 40} fill={night ? '#14315A' : '#3F9BC4'} />
          {[0, 1, 2, 3].map((i) => <Path key={i} d={`M ${20 + i * 40} ${base - 25 + i * 15} q 15 -6 30 0 t 30 0 M ${200 + i * 20} ${base - 18 + i * 13} q 15 -6 30 0`} stroke="#FFF" strokeOpacity="0.55" strokeWidth="2" fill="none" />)}
          <Path d={`M 0 ${base + 10} Q 90 ${base + 5} 150 ${H} H 0 Z`} fill={night ? '#3A2F22' : '#D9B36C'} />
          <Path d="M -5 30 Q 55 40 105 75" stroke="#6D5A3A" strokeWidth="4" fill="none" />
          {[[18, 26], [34, 46], [52, 32], [66, 60], [84, 52], [98, 82]].map(([x, y], i) => <Ellipse key={x} cx={x} cy={y} rx="13" ry="5" fill="#7C8F4E" transform={`rotate(${i % 2 ? 35 : -30} ${x} ${y})`} />)}
          {[[32, H - 30], [66, H - 14], [98, H - 26]].map(([x, y]) => (
            <G key={x}>
              <Path d={`M ${x} ${y} L ${x - 4} ${H}`} stroke="#4E7F4A" strokeWidth="3" />
              <Blossom x={x} y={y} r={13} fill="#D7263D" heart="#8E1024" />
            </G>
          ))}
        </G>
      )}
    </G>
  );
}

// Divit: köşeye çapraz duran tüy kalem
const Quill = ({ x, y }) => (
  <G transform={`translate(${x} ${y}) rotate(38)`}>
    <Path d="M 0 -150 C 34 -128 30 -66 6 -26 L 0 -18 L -5 -30 C -26 -74 -24 -124 0 -150 Z" fill="#E9E4DA" stroke="#8C8478" strokeWidth="1" />
    <Path d="M 0 -145 Q 3 -80 0 0" stroke="#6E6254" strokeWidth="2.5" fill="none" />
    <Path d="M -3 0 L 3 0 L 0 18 Z" fill="#C9A44C" />
  </G>
);

export default function Art({ style, color, scene, time, height: H }) {
  const night = color === '#2A2E37';
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      {style === 'classic' && <Rect width={W} height={H} fill={color} />}
      {(style === 'scene' || style === 'glass' || style === 'cover') && <Scene scene={scene} time={time} H={H} />}
      {style === 'glass' && <Rect x="24" y="44" width={W - 48} height={H - 88} rx="18" fill={color} fillOpacity="0.58" stroke="#FFF" strokeOpacity="0.25" />}
      {style === 'scene' && <Rect x="34" y={H * 0.2} width={W - 68} height={H * 0.5} rx="16" fill={time === 'night' ? '#0B1030' : '#FFFFFF'} fillOpacity={time === 'night' ? 0.55 : 0.76} />}
      {style === 'postit' && (
        <G>
          <Rect width={W} height={H} fill="#C9A577" />
          {spots(90, 7).map(([a, b], i) => <Circle key={i} cx={a * W} cy={b * H} r={1 + (i % 3)} fill="#8F6B42" opacity="0.35" />)}
          <G transform={`rotate(-2 ${W / 2} ${H / 2})`}>
            {[14, 10, 6].map((d) => <Rect key={d} x={30 + d * 0.5} y={40 + d} width={W - 60} height={H - 80} fill="#3B2A16" opacity="0.09" />)}
            <Path d={`M 30 40 H ${W - 30} V ${H - 90} L ${W - 80} ${H - 40} H 30 Z`} fill={color} />
            <Path d={`M ${W - 30} ${H - 90} Q ${W - 62} ${H - 82} ${W - 80} ${H - 40} Q ${W - 70} ${H - 74} ${W - 30} ${H - 90} Z`} fill="#000" opacity="0.14" />
            <Rect x={W / 2 - 45} y="28" width="90" height="28" fill="#FFF" opacity="0.5" />
          </G>
        </G>
      )}
      {style === 'book' && (
        <G>
          <Rect width={W} height={H} fill="#5B3A29" />
          {[10, 7, 4].map((d) => <Rect key={d} x="8" y={16 + d} width={W - 24 + d} height={H - 40} rx="6" fill={night ? '#4A4F5C' : '#D8CBA8'} />)}
          <Rect x="8" y="14" width={W - 24} height={H - 40} rx="6" fill={color} />
          <Defs>
            <LinearGradient id="gutter" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#000" stopOpacity="0.28" /><Stop offset="1" stopColor="#000" stopOpacity="0" /></LinearGradient>
          </Defs>
          <Rect x="8" y="14" width="42" height={H - 40} fill="url(#gutter)" />
          {Array.from({ length: Math.floor((H - 100) / 30) }, (_, i) => <Path key={i} d={`M 40 ${70 + i * 30} H ${W - 34}`} stroke={night ? '#FFF' : '#7A6A4A'} strokeOpacity="0.14" />)}
          <Path d={`M ${W - 70} 14 v 52 l 11 -10 l 11 10 v -52 Z`} fill="#B23A48" />
          <Quill x={W - 74} y={H - 40} />
          <G transform={`translate(30 ${H - 72})`}>
            <Rect x="0" y="14" width="38" height="30" rx="7" fill="#1E2A4A" />
            <Rect x="9" y="4" width="20" height="12" rx="3" fill="#C9A44C" />
          </G>
        </G>
      )}
    </Svg>
  );
}
