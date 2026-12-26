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
      {scene === 'paris' && (
        <G>
          <Circle cx={60} cy={60} r={22} fill={sun} />
          <Path d={`M 0 ${base + 25} Q 90 ${base + 5} 180 ${base + 25} T 360 ${base + 20} V ${H} H 0 Z`} fill={night ? '#152A24' : '#7FA878'} />
          <G transform={`translate(250 ${base + 30})`} fill={night ? '#D9A93F' : '#4A3B4F'}>
            <Path d="M -62 0 Q -24 -52 -15 -112 L -6 -215 L 0 -245 L 6 -215 L 15 -112 Q 24 -52 62 0 L 38 0 Q 0 -62 -38 0 Z" />
            <Rect x="-32" y="-68" width="64" height="8" />
            <Rect x="-20" y="-118" width="40" height="7" />
            <Rect x="-1.5" y="-262" width="3" height="20" />
          </G>
          {[20, 52, 84, 118, 150].map((x, i) => (
            <G key={x}>
              <Rect x={x - 2} y={H - 30 - (i % 2) * 8} width="4" height="18" fill="#6B4636" />
              <Circle cx={x} cy={H - 36 - (i % 2) * 8} r="15" fill={night ? '#1F3D2B' : '#4F8A55'} />
            </G>
          ))}
        </G>
      )}
      {scene === 'mills' && (
        <G>
          <Circle cx={70} cy={base - 110} r={32} fill={sun} />
          <Path d={`M 0 ${base - 5} Q 100 ${base - 60} 210 ${base - 20} T 360 ${base - 45} V ${H} H 0 Z`} fill={night ? '#3A2E24' : '#D7A85A'} />
          <Path d={`M 0 ${base + 35} Q 140 ${base} 360 ${base + 30} V ${H} H 0 Z`} fill={night ? '#2A2119' : '#B9813F'} />
          {/* taban, ön tarlanın o noktadaki yüksekliğine gömülür */}
          {[[250, base + 15, 1], [322, base + 24, 0.68], [160, base + 17, 0.5]].map(([x, y, k]) => (
            <G key={x} transform={`translate(${x} ${y}) scale(${k})`}>
              <Path d="M -26 10 L -19 -72 H 19 L 26 10 Z" fill={night ? '#B9B4C8' : '#FBF7EE'} />
              <Path d="M -22 -72 L 0 -98 L 22 -72 Z" fill="#6E4A38" />
              <Rect x="-6" y="-14" width="12" height="24" rx="5" fill="#6E4A38" />
              {[20, 110, 200, 290].map((a) => (
                <G key={a} transform={`translate(0 -70) rotate(${a})`}>
                  <Path d="M 0 0 H 66" stroke="#5A4032" strokeWidth="3" />
                  <Path d="M 16 2 H 66 V 17 H 16 Z M 28 2 V 17 M 41 2 V 17 M 54 2 V 17" stroke="#5A4032" strokeWidth="1.5" fill="#EADFC8" fillOpacity="0.55" />
                </G>
              ))}
              <Circle cy="-70" r="5" fill="#5A4032" />
            </G>
          ))}
          {spots(24, 9).map(([a, b], i) => <Path key={i} d={`M ${a * W} ${H - 4 - b * 40} l 3 -12 l 3 12`} stroke="#F0CE7E" strokeWidth="1.5" fill="none" />)}
        </G>
      )}
      {scene === 'london' && (
        <G>
          <Circle cx={285} cy={70} r={24} fill={sun} />
          <G fill={night ? '#141831' : '#5A4A5E'}>
            <Path d={`M 0 ${base} V ${base - 40} h 22 v -18 h 8 v 18 h 24 l 14 -16 l 14 16 v 12 h 20 v -34 h 26 v 34 h 26 V ${base} Z`} />
            <Path d={`M 214 ${base} v -130 h -4 v -34 h 6 l 14 -34 l 14 34 h 6 v 34 h -4 v 130 Z`} />
            <Path d={`M 250 ${base} v -36 q 26 -46 52 0 v 12 h 14 v -28 h 6 v -14 h 4 v 14 h 6 v 28 h 28 V ${base} Z`} />
          </G>
          <Circle cx={230} cy={base - 147} r={11} fill="#F6E7B0" />
          <Path d={`M 230 ${base - 147} v -8 m 0 8 h 6`} stroke="#3A2A20" strokeWidth="1.8" />
          {/* Thames: rıhtım ve dalgalar */}
          <Rect y={base} width={W} height={H - base} fill={night ? '#10233F' : '#6D8CA6'} />
          <Rect y={base - 3} width={W} height="6" fill={night ? '#2A2436' : '#7C6A66'} />
          {[20, 90, 165, 240, 310].map((x) => <Path key={x} d={`M ${x} ${base + 13} q 8 -4 16 0 t 16 0`} stroke="#FFF" strokeOpacity="0.5" strokeWidth="1.5" fill="none" />)}
          {/* Düz taş köprü: kemerler, tabliye ve korkuluk */}
          <Rect y={base + 37} width={W} height={H - base - 37} fill={night ? '#3C3040' : '#A88470'} />
          {[0, 90, 180, 270].map((x) => (
            <G key={x}>
              <Path d={`M ${x + 12} ${H} V ${base + 70} Q ${x + 45} ${base + 38} ${x + 78} ${base + 70} V ${H} Z`} fill={night ? '#10233F' : '#6D8CA6'} />
              <Path d={`M ${x + 28} ${H - 8} q 8 -4 16 0 t 16 0`} stroke="#FFF" strokeOpacity="0.45" strokeWidth="1.5" fill="none" />
            </G>
          ))}
          <Rect y={base + 37} width={W} height="9" fill={night ? '#57465A' : '#C9A68C'} />
          <Rect y={base + 23} width={W} height="14" fill={night ? '#10233F' : '#6D8CA6'} fillOpacity="0.35" />
          {Array.from({ length: 30 }, (_, i) => <Rect key={i} x={4 + i * 12} y={base + 24} width="4" height="13" rx="2" fill={night ? '#8A7488' : '#6E5146'} />)}
          <Rect y={base + 20} width={W} height="5" rx="2" fill={night ? '#B29BB0' : '#5A4036'} />
          {/* Lambalar korkuluğun üstünde, ayakların hizasında */}
          {[30, 330].map((x) => (
            <G key={x}>
              <Rect x={x - 6} y={base + 14} width="12" height="32" fill={night ? '#57465A' : '#8C6A58'} />
              <Path d={`M ${x} ${base + 14} V ${base - 14}`} stroke="#1F1B24" strokeWidth="4" />
              <Circle cx={x} cy={base - 22} r={15} fill="#FFD36B" opacity="0.35" />
              <Path d={`M ${x - 8} ${base - 30} h 16 l -3 16 h -10 Z`} fill="#FFD36B" stroke="#1F1B24" strokeWidth="2" />
              <Path d={`M ${x - 10} ${base - 30} l 10 -7 l 10 7 Z`} fill="#1F1B24" />
            </G>
          ))}
        </G>
      )}
      {scene === 'cappadocia' && (
        <G>
          <Circle cx={300} cy={base - 95} r={30} fill={sun} />
          {[[78, 74, 30, '#C9485B', '#F6D27A'], [205, 138, 19, '#2F6F8F', '#F4ECD8'], [285, 66, 13, '#7A4B9A', '#F6A9BE'], [140, 40, 9, '#D9772F', '#FBF5E6']].map(([x, y, r, a, b]) => (
            <G key={x} transform={`translate(${x} ${y})`}>
              <Path d={`M 0 ${-r} C ${r * 1.35} ${-r} ${r * 1.2} ${r * 0.45} ${r * 0.28} ${r * 1.25} H ${-r * 0.28} C ${-r * 1.2} ${r * 0.45} ${-r * 1.35} ${-r} 0 ${-r} Z`} fill={a} />
              <Ellipse rx={r * 0.38} ry={r * 0.98} fill={b} />
              <Path d={`M ${-r * 0.25} ${r * 1.25} L ${-r * 0.18} ${r * 1.65} M ${r * 0.25} ${r * 1.25} L ${r * 0.18} ${r * 1.65}`} stroke="#4A3426" strokeWidth="1" />
              <Rect x={-r * 0.22} y={r * 1.65} width={r * 0.44} height={r * 0.34} fill="#6B4636" />
            </G>
          ))}
          <Path d={`M 0 ${base} Q 90 ${base - 30} 180 ${base - 5} T 360 ${base - 15} V ${H} H 0 Z`} fill={night ? '#3B2C38' : '#D8A77E'} />
          {[[30, 62, 17], [66, 92, 21], [108, 52, 14], [262, 70, 18], [306, 100, 22], [345, 58, 15]].map(([x, h, w]) => (
            <G key={x}>
              <Path d={`M ${x - w} ${base + 45} Q ${x - w * 0.55} ${base + 45 - h * 0.7} ${x - 5} ${base + 45 - h} H ${x + 5} Q ${x + w * 0.55} ${base + 45 - h * 0.7} ${x + w} ${base + 45} Z`} fill={night ? '#5A4250' : '#E7C29A'} />
              <Path d={`M ${x - 11} ${base + 47 - h} L ${x} ${base + 30 - h} L ${x + 11} ${base + 47 - h} Z`} fill={night ? '#2E2029' : '#8C5A45'} />
              <Rect x={x - 3} y={base + 25} width="6" height="9" rx="3" fill={night ? '#FFD36B' : '#7A5040'} />
            </G>
          ))}
          <Path d={`M 0 ${base + 40} Q 180 ${base + 18} 360 ${base + 40} V ${H} H 0 Z`} fill={night ? '#2A1F29' : '#B57E5C'} />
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

// Defter çizgileri: yazı varsa onun satırlarına oturur
const ruledLines = (H, { first, step } = { first: 70, step: 30 }) => {
  const from = first - Math.floor((first - 56) / step) * step;
  return Array.from({ length: Math.max(0, Math.floor((H - 50 - from) / step) + 1) }, (_, i) => from + i * step);
};

export default function Art({ style, color, scene, time, height: H, rules }) {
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
          {ruledLines(H, rules).map((y) => <Path key={y} d={`M 40 ${y} H ${W - 34}`} stroke={night ? '#FFF' : '#7A6A4A'} strokeOpacity="0.14" />)}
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
