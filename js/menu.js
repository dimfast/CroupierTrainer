// The menu tree is data. A node is one of:
//   submenu  — `children: [...]`
//   exercise — `exercise: <id from exercises/registry.js>` (settings → run → results)
//   view     — `view: <id from views/registry.js>` (a read-only screen, e.g. a reference)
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
          children: [
            {
              id: 'practice',
              title: S.menu.practice.title,
              description: S.menu.practice.description,
              icon: 'play',
              exercise: 'picture-bets',
            },
            {
              id: 'reference',
              title: S.menu.reference.title,
              description: S.menu.reference.description,
              icon: 'book',
              view: 'picture-bets-reference',
            },
          ],
        },
      ],
    },
  ],
};
