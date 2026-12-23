// Every game in the collection. To add one: give it a scene and a panel in index.html, then list it here.
import type Phaser from 'phaser';
import { DecantScene, progress } from './decant/DecantScene.ts';
import { decantPanel } from './decant/panel.ts';
import { ThreadScene, threadProgress } from './thread/ThreadScene.ts';
import { threadPanel } from './thread/panel.ts';
import { RummageScene } from './rummage/RummageScene.ts';
import { rummagePanel } from './rummage/panel.ts';
export interface Game { id: string; name: string; scene: new () => Phaser.Scene; status: () => string; panel: (g: Phaser.Game) => { enter(): void } }
export const GAMES: Game[] = [
  { id: 'decant', name: 'Decant', scene: DecantScene, status: () => 'Play level ' + progress().n, panel: decantPanel },
  { id: 'thread', name: 'Wordspool', scene: ThreadScene, status: () => 'Play level ' + threadProgress().n, panel: threadPanel },
  { id: 'rummage', name: 'Rummage', scene: RummageScene, status: () => 'Play', panel: rummagePanel },
];
