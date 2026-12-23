// Every game in the collection. To add one: give it a scene and a panel in index.html, then list it here.
import type Phaser from 'phaser';
import { DecantScene, progress } from './decant/DecantScene.ts';
import { decantPanel } from './decant/panel.ts';
import { HunchScene, progress as hunchProgress } from './hunch/HunchScene.ts';
import { hunchPanel } from './hunch/panel.ts';
export interface Game { id: string; name: string; scene: new () => Phaser.Scene; status: () => string; panel: (g: Phaser.Game) => { enter(): void } }
export const GAMES: Game[] = [
  { id: 'decant', name: 'Decant', scene: DecantScene, status: () => 'Play level ' + progress().n, panel: decantPanel },
  { id: 'hunch', name: 'Hunch', scene: HunchScene, status: () => 'Play puzzle ' + hunchProgress().n, panel: hunchPanel },
];
