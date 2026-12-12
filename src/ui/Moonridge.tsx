import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { enamel } from '../theme';

// Layered, static paper-cut landscape. All details live inside a single decorative surface.
const palettes = {
  night: ['#243263', '#53629E', '#414D83', '#182348', '#F6D99E'],
  good: ['#294765', '#658FA4', '#436883', '#132C46', '#FFE7B1'],
  wolf: ['#502C47', '#A95C57', '#723F54', '#271934', '#FFBD87'],
  third: ['#493269', '#8E71A7', '#634785', '#271C42', '#FFD8AB'],
};

function pines(count: number, scale: number, y: number) {
  return Array.from({ length: count }, (_, i) => {
    const x = Math.round(i * 484 / (count - 1));
    const h = Math.round(scale * (18 + (i * 31 % 23) + Math.abs(x - 242) / 6));
    const r = Math.ceil(h / 5);
    return `M${x} ${y - h}l${r} ${h * 0.55}h-${r * 0.5}l${r} ${h * 0.45}h-${3 * r}l${r} -${h * 0.45}h-${r * 0.5}Z`;
  }).join('');
}
const mid = pines(52, 0.8, 145);
const near = pines(28, 1.3, 163);

export function Moonridge({ tone = 'night', height = 128 }: { tone?: keyof typeof palettes; height?: number }) {
  const [sky, mist, hill, pine, moon] = palettes[tone];
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ height, width: '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: sky }}>
    <Svg width="100%" height="100%" viewBox="0 0 480 160" preserveAspectRatio="xMidYMid meet">
      <Circle cx={240} cy={74} r={64} fill={moon} opacity={0.06} />
      <Circle cx={240} cy={74} r={49} fill="none" stroke={moon} strokeOpacity={0.4} />
      <Circle cx={240} cy={74} r={40} fill={moon} />
      <Path d="M34 42h12m-6-6v12m106-23h14m-7-7v14m166 20h10m-5-5v10m74-30h12m-6-6v12M95 56h3M132 64h3M365 22h3M65 17h3M441 61h3M198 26h2M298 15h2" stroke={enamel.pearl} strokeWidth={1.5} />
      <Path fill={mist} d="M-600 66H0L54 84 112 53 174 90 207 76 237 96 276 71 311 85 377 48 428 76 480 63H1080V160H-600Z" />
      <Path fill={hill} d="M-600 86H0L67 71 120 101 150 86 226 113 273 107 326 83 369 94 421 70 480 89H1080V160H-600Z" />
      <Path fill={hill} d={mid} />
      <Path fill={pine} d="M-600 118H0Q105 108 208 132L274 115 296 124Q397 100 480 114H1080V160H-600Z" />
      <Path fill={pine} d={near} />
      <Path fill={pine} d="M214 131L221 111 236 102 244 89 239 81 242 72 251 78 258 77 270 66 269 80 259 91 257 113 265 126Z" />
      <Path d="M130 116L150 101 172 116V132H130ZM137 110V96H142V109" fill={pine} />
      <Path d="M144 118h4v6h-4zM154 118h4v6h-4z" fill={moon} />
    </Svg>
  </View>;
}
