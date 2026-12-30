// 染色規則（場上、洞府、御劍、儀式共用；頭像用的 stain() 是同一套算式）：
// 一般染色避開膚色；大幅改色（青袍）只染靛藍的布料，頭髮、劍與鞋保持原色。
import { float, max, mix, smoothstep, vec3 } from 'three/tsl';
export const tinted = (rgb, dye) => {
  const skin = smoothstep(0.06, 0.20, rgb.r.sub(rgb.b)).mul(smoothstep(0.35, 0.60, rgb.r)), cloth = smoothstep(1.12, 1.35, rgb.b.add(0.004).div(rgb.r.add(0.004)));
  return rgb.mul(mix(vec3(1), dye, mix(float(1).sub(skin), cloth, smoothstep(1.35, 1.5, max(dye.x, dye.y, dye.z)))));
};
