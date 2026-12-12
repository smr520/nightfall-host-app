import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { ROLE_IDS, type Role } from '../game/roles';
import { useTheme } from './appearance';

const glyph = {
  moon: 'M54 17A34 34 0 1 0 84 57Q65 75 47 60L36 43L49 45L59 31L64 47L79 51L68 59M55 49L59 51M72 20V35M65 28H79',
  wolf: 'M18 21L40 34H60L82 21L76 50L81 62L67 60L55 81H45L33 60L19 62L24 50ZM24 34L33 40M76 34L67 40M33 48L43 53L47 67H53L57 53L67 48M47 68L50 72L53 68',
  wheat: 'M50 83V38M50 42Q34 30 50 14Q66 30 50 42ZM50 56Q29 55 26 34Q45 35 50 56ZM50 56Q71 55 74 34Q55 35 50 56ZM50 76Q28 74 23 55Q43 54 50 76ZM50 76Q72 74 77 55Q57 54 50 76Z',
  eye: 'M13 52Q50 10 87 52Q50 94 13 52ZM50 34A18 18 0 1 0 50.1 34M50 43L56 52L50 61L44 52ZM50 14V23M50 81V88M23 23L29 30M77 23L71 30',
  vial: 'M37 20H63V28H37ZM42 28V41L24 66Q19 80 35 80H65Q81 80 76 66L58 41V28M32 56C43 50 55 65 68 56M43 69H45M56 65H58M73 23V41M64 32H82',
  compass: 'M50 22A28 28 0 1 0 50.1 22M50 13V32M50 68V87M13 50H32M68 50H87M34 66L44 44L66 34L56 56ZM44 44L56 56',
  shield: 'M50 14L79 26V47Q79 68 50 86Q21 68 21 47V26ZM50 25V73M32 35L50 47L68 35',
  crown: 'M21 35L38 48L50 23L62 48L79 35L71 66H29ZM31 75H69M50 47L55 54L50 61L45 54Z',
  mask: 'M17 34Q32 25 50 36Q68 25 83 34Q80 70 62 67L50 78L38 67Q20 70 17 34ZM29 43Q42 43 44 55Q31 55 29 43ZM71 43Q58 43 56 55Q69 55 71 43Z',
  bloom: 'M50 83V59M50 60Q25 43 50 15Q75 43 50 60ZM50 60Q20 62 17 32L38 40M50 60Q80 62 83 32L62 40M30 70L50 80L70 70',
  star: 'M50 12L60 40L86 50L60 60L50 88L40 60L14 50L40 40ZM50 39L58 50L50 61L42 50ZM24 24L32 32M68 68L76 76M24 76L32 68M68 32L76 24',
  sun: 'M18 64H82M28 74H72M42 84H58M29 64A21 21 0 0 1 71 64M50 14V32M24 24L34 36M76 24L66 36M14 44L22 48M86 44L78 48',
  balance: 'M50 17V77M34 78H66M20 34L50 26L80 34M26 33L14 57H38L26 33M74 33L62 57H86L74 33M14 57Q26 75 38 57M62 57Q74 75 86 57',
};
type Mark = keyof typeof glyph;
const families: Record<Role, Mark> = {
  wolf: 'wolf', villager: 'wheat', seer: 'eye', witch: 'vial', hunter: 'compass', idiot: 'mask', guard: 'shield',
  'wolf-beauty': 'bloom', knight: 'shield', 'wolf-king': 'crown', 'white-wolf-king': 'crown', gargoyle: 'mask',
  gravekeeper: 'compass', dreamer: 'moon', 'red-moon-apostle': 'moon', 'hunter-demon': 'compass', 'pure-white': 'sun',
  'wolf-shaman': 'eye', nightmare: 'moon', 'time-wolf-consort': 'compass', 'sequence-prince': 'crown', 'magic-mirror': 'eye',
  'awakened-hidden-wolf': 'wolf', 'miracle-merchant': 'balance', 'lucky-one': 'star', 'evil-knight': 'shield', 'lone-girl': 'moon',
  'sun-eater': 'sun', 'light-earl': 'sun', 'fragrance-shadow': 'bloom', 'awakened-wolf-king': 'crown', 'moon-seer': 'eye',
  'venom-witch': 'vial', 'marksman-hunter': 'compass', 'assassin-white-wolf-king': 'crown', 'vortex-villager': 'wheat',
  'awakened-guard': 'shield', 'awakened-knight': 'shield', 'awakened-wolf-beauty': 'bloom', 'awakened-seer': 'eye', fox: 'wolf',
  medium: 'eye', poisoner: 'vial', raven: 'moon', 'treasure-master': 'balance', 'nine-tails': 'star', baize: 'sun', dancer: 'bloom', masked: 'mask', 'mech-wolf': 'wolf',
};

export function Crest({ role, mark = 'moon', size = 56, tint }: { role?: Role; mark?: Mark; size?: number; tint?: string }) {
  const { colors } = useTheme();
  const ink = tint ?? colors.accent;
  const angle = role ? ROLE_IDS.indexOf(role) * 2 * Math.PI / ROLE_IDS.length : 0;
  return <Svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round" aria-hidden pointerEvents="none">
    {size >= 60 ? <><Circle cx={50} cy={50} r={48} strokeWidth={0.8} opacity={0.55} />
      <Circle cx={50} cy={50} r={44} strokeDasharray="1 4" strokeWidth={1.3} />
      <Circle cx={50 + 46 * Math.sin(angle)} cy={50 - 46 * Math.cos(angle)} r={3} fill={ink} />
    </> : null}
    <Path d={glyph[role ? families[role] : mark]} strokeWidth={size >= 60 ? 2.2 : 4} />
  </Svg>;
}
