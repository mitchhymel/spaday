// Every game in the collection. To add one: give it a scene and a panel in index.html, then list it here.
import type Phaser from 'phaser';
import { DecantScene, progress } from './decant/DecantScene.ts';
import { decantPanel } from './decant/panel.ts';
import { ThreadScene, threadProgress } from './thread/ThreadScene.ts';
import { threadPanel } from './thread/panel.ts';
import { RummageScene } from './rummage/RummageScene.ts';
import { rummagePanel } from './rummage/panel.ts';
import { HunchScene, progress as hunchProgress } from './hunch/HunchScene.ts';
import { hunchPanel } from './hunch/panel.ts';
import { MosslightScene, status as mosslightStatus } from './mosslight/MosslightScene.ts';
import { mosslightPanel } from './mosslight/panel.ts';
import { OvergrownScene, progress as overgrown } from './overgrown/OvergrownScene.ts';
import { overgrownPanel } from './overgrown/panel.ts';
import { JangleScene, progress as jangle } from './jangle/JangleScene.ts';
import { janglePanel } from './jangle/panel.ts';
import { ClutchScene, status as clutchStatus } from './clutch/ClutchScene.ts';
import { clutchPanel } from './clutch/panel.ts';
export interface Game { id: string; name: string; scene: new () => Phaser.Scene; status: () => string; panel: (g: Phaser.Game) => { enter(): void } }
export const GAMES: Game[] = [
  { id: 'decant', name: 'Decant', scene: DecantScene, status: () => 'Play level ' + progress().n, panel: decantPanel },
  { id: 'thread', name: 'Wordspool', scene: ThreadScene, status: () => 'Play level ' + threadProgress().n, panel: threadPanel },
  { id: 'rummage', name: 'Rummage', scene: RummageScene, status: () => 'Play', panel: rummagePanel },
  { id: 'hunch', name: 'Hunch', scene: HunchScene, status: () => 'Play puzzle ' + hunchProgress().n, panel: hunchPanel },
  { id: 'mosslight', name: 'Mosslight', scene: MosslightScene, status: mosslightStatus, panel: mosslightPanel },
  { id: 'overgrown', name: 'Overgrown', scene: OvergrownScene, status: () => 'Play level ' + overgrown().n, panel: overgrownPanel },
  { id: 'jangle', name: 'Jangle', scene: JangleScene, status: () => 'Play level ' + jangle().n, panel: janglePanel },
  { id: 'clutch', name: 'Clutch', scene: ClutchScene, status: clutchStatus, panel: clutchPanel },
];
