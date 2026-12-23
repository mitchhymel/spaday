// Lets scenes work in CSS pixels while the canvas is drawn at the screen's own density.
import Phaser from 'phaser';
export const density = () => Math.min(window.devicePixelRatio || 1, 2.5);
export function cssCamera(scene: Phaser.Scene, layout: (w: number, h: number) => void) {
  const fit = () => {
    const d = density(); scene.cameras.main.setOrigin(0, 0).setZoom(d);
    if (scene.scale.width > 10 && scene.scale.height > 10) layout(scene.scale.width / d, scene.scale.height / d);
  };
  scene.scale.on(Phaser.Scale.Events.RESIZE, fit);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off(Phaser.Scale.Events.RESIZE, fit));
  fit();
}
