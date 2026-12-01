// The menu tree is data. A node is either a submenu (`children`)
// or an exercise (`exercise: <id from exercises/registry.js>`).
// The Back button is added automatically on every level except the root.

import { S } from './strings.js';

export const menu = {
  id: '',
  title: S.appTitle,
  children: [
    {
      id: 'roulette',
      title: S.menu.roulette.title,
      description: S.menu.roulette.description,
      icon: 'wheel',
      children: [
        {
          id: 'picture-bets',
          title: S.menu.pictureBets.title,
          description: S.menu.pictureBets.description,
          icon: 'chip',
          exercise: 'picture-bets',
        },
      ],
    },
  ],
};
