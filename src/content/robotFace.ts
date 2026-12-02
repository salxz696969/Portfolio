export const robotFaces = {
  cartoon: "/robot-face-cartoon.webp",
  features: "/robot-face-features.webp",
} as const;

export type FaceStyle = keyof typeof robotFaces;
