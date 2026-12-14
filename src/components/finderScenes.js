/* The finder's pick is shown in a scene photo of that exact machine: the model number on the machine in the picture
   must be the one recommended (a Hydra 13 pick must not show a Hydra 9). One entry per machine of finderRules.js M;
   scripts/check-finder-pick.mjs fails the build when a machine has no picture of its own or the file is missing.
   pos / posPhone: where the machine sits in the picture, so the tall computer crop and the wide phone crop keep it. */
export const SCENE = {
  xrf: { file: "home-product-xrf-scene.webp", pos: "72% 50%", posPhone: "60% 45%" },
  vertigo: { file: "home-product-vertigo-scene.webp", pos: "80% 50%", posPhone: "60% 45%" },
  cobra8: { file: "finder-pick-cobra8.webp", pos: "52% 60%", posPhone: "50% 62%" },
  cobra10: { file: "home-product-cobra-scene.webp", pos: "64% 50%", posPhone: "60% 45%" },
  cobra14: { file: "finder-pick-cobra14.webp", pos: "52% 60%", posPhone: "50% 62%" },
  hydra7: { file: "finder-pick-hydra7.webp", pos: "52% 60%", posPhone: "50% 62%" },
  hydra9: { file: "home-product-hydra-gen2-scene.webp", pos: "74% 50%", posPhone: "60% 45%" },
  hydra13: { file: "finder-pick-hydra13.webp", pos: "52% 60%", posPhone: "50% 62%" },
  hydra16: { file: "finder-pick-hydra16.webp", pos: "52% 60%", posPhone: "50% 62%" },
};
