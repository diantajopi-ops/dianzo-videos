// Urutan video: hook -> versi polos -> 10 teknik satu per satu -> penutup. Ubah teks/kamera/durasi di sini.
export const STEPS = [
  ['Displacement', 'bidang mulus jadi pegunungan'],
  ['Procedural textures', 'batu, lumut, dan salju dari rumus'],
  ['Alpha-cut foliage', 'tiap cabang punya daun jarum'],
  ['Instancing', 'beberapa model, ribuan salinan'],
  ['Soft shadows', 'tebing mulai menghalangi matahari'],
  ['Subsurface scattering', 'cahaya tembus kelopak bunga'],
  ['Planar reflection', 'danau jadi cermin'],
  ['Animated normals', 'airnya mulai bergerak'],
  ['Volumetric fog', 'kabut di danau saat golden hour'],
  ['Emissive + bloom', 'jendela dan lampu menyala'],
];

// cam/look: [awal, akhir] — kamera bergerak pelan selama segmen
const CAMS = [
  { cam: [[0, 24, 40], [6, 26, 32]], look: [[0, 70, -260], [-8, 68, -260]] },             // 1 displacement: gunung
  { cam: [[-10, 10, 2], [-5, 10, -2]], look: [[15, 15, -48], [15, 15, -48]] },             // 2 tekstur: tebing
  { cam: [[-48, 9, 12], [-53, 9, 7]], look: [[-78, 13, -40], [-80, 13, -42]] },           // 3 foliage: hutan kiri
  { cam: [[6, 3.6, 78], [4, 3.3, 70]], look: [[0, 5, -30], [0, 5, -34]] },                  // 4 instancing: padang rumput
  { cam: [[-22, 16, 16], [-17, 15, 11]], look: [[12, 4, -34], [12, 4, -34]] },             // 5 bayangan tebing
  { cam: [[9, 1.4, 60], [10, 1.3, 57]], look: [[15, 1.6, 48], [15, 1.5, 47]] },            // 6 sss: bunga dekat
  { cam: [[-8, 4, 30], [-3, 4, 25]], look: [[12, 10, -46], [12, 10, -46]] },              // 7 refleksi
  { cam: [[6, 4, -16], [8, 4.5, -20]], look: [[15.5, 9, -44], [15.5, 10, -44]] },        // 8 air terjun
  { cam: [[-4, 9, 64], [0, 8.5, 57]], look: [[-6, 20, -120], [-4, 20, -120]] },             // 9 kabut
  { cam: [[-24, 5, 40], [-26, 4.6, 36]], look: [[-40, 4, 16], [-40, 4, 16]] },            // 10 bloom: kabin
];
const WIDE = { cam: [[-16, 8, 66], [-10, 7.5, 58]], look: [[-14, 20, -120], [-8, 20, -120]] };

const T_HOOK = 2.6, T_BASE = 2.8, T_STEP = 3.3, T_OUT = 4, T_RECAP = 4;
export const TIMELINE = [];
let t = 0;
const push = (o, dur) => { TIMELINE.push({ ...o, start: t, dur }); t += dur; };
push({ kind: 'hook', step: 10, light: 'dusk', ...WIDE }, T_HOOK);
push({ kind: 'base', step: 0, light: 'day', cam: [[-2, 9, 66], [2, 8.5, 59]], look: [[-6, 20, -120], [-2, 20, -120]] }, T_BASE);
CAMS.forEach((c, i) => push({ kind: 'step', step: i + 1, light: i + 1 >= 10 ? 'dusk' : i + 1 >= 9 ? 'golden' : 'day', ...c }, T_STEP));
push({ kind: 'outro', step: 10, light: 'dusk', lightTo: 'night', cam: [[-30, 6, 44], [4, 9, 68]], look: [[-24, 12, -80], [-6, 20, -120]] }, T_OUT);
push({ kind: 'recap', step: 10, light: 'night', cam: [[4, 9, 68], [6, 10, 72]], look: [[-6, 20, -120], [-6, 21, -120]] }, T_RECAP);
export const DURATION = t;
