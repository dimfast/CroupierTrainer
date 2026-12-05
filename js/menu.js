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
        {
          id: 'call-bets',
          title: S.menu.callBets.title,
          description: S.menu.callBets.description,
          icon: 'track',
          children: [
            {
              id: 'practice',
              title: S.menu.callPractice.title,
              description: S.menu.callPractice.description,
              icon: 'play',
              exercise: 'call-bets',
            },
            {
              id: 'reference',
              title: S.menu.callReference.title,
              description: S.menu.callReference.description,
              icon: 'book',
              view: 'coming-soon',
            },
          ],
        },
        {
          id: 'payouts',
          title: S.menu.payouts.title,
          description: S.menu.payouts.description,
          icon: 'stack',
          children: [
            {
              id: 'practice',
              title: S.menu.payoutsPractice.title,
              description: S.menu.payoutsPractice.description,
              icon: 'play',
              exercise: 'payouts',
            },
            {
              id: 'reference',
              title: S.menu.payoutsReference.title,
              description: S.menu.payoutsReference.description,
              icon: 'book',
              view: 'coming-soon',
            },
          ],
        },
        {
          id: 'wheel',
          title: S.menu.wheel.title,
          description: S.menu.wheel.description,
          icon: 'wheel',
          children: [
            {
              id: 'reference',
              title: S.menu.wheelReference.title,
              description: S.menu.wheelReference.description,
              icon: 'book',
              view: 'wheel-reference',
            },
            {
              id: 'colour',
              title: S.menu.wheelColour.title,
              description: S.menu.wheelColour.description,
              icon: 'play',
              exercise: 'wheel-colour',
            },
            {
              id: 'sector',
              title: S.menu.wheelSector.title,
              description: S.menu.wheelSector.description,
              icon: 'play',
              exercise: 'wheel-sector',
            },
            {
              id: 'neighbour',
              title: S.menu.wheelNeighbour.title,
              description: S.menu.wheelNeighbour.description,
              icon: 'play',
              exercise: 'wheel-neighbour',
            },
            {
              id: 'opposite',
              title: S.menu.wheelOpposite.title,
              description: S.menu.wheelOpposite.description,
              icon: 'play',
              exercise: 'wheel-opposite',
            },
            {
              id: 'neighbours',
              title: S.menu.wheelNeighbours.title,
              description: S.menu.wheelNeighbours.description,
              icon: 'play',
              exercise: 'wheel-neighbours',
            },
            {
              id: 'sequence',
              title: S.menu.wheelSequence.title,
              description: S.menu.wheelSequence.description,
              icon: 'play',
              exercise: 'wheel-sequence',
            },
            {
              id: 'missing',
              title: S.menu.wheelMissing.title,
              description: S.menu.wheelMissing.description,
              icon: 'play',
              exercise: 'wheel-missing',
            },
            {
              id: 'find',
              title: S.menu.wheelFind.title,
              description: S.menu.wheelFind.description,
              icon: 'play',
              exercise: 'wheel-find',
            },
            {
              id: 'name',
              title: S.menu.wheelName.title,
              description: S.menu.wheelName.description,
              icon: 'play',
              exercise: 'wheel-name',
            },
          ],
        },
      ],
    },
    {
      id: 'baccarat',
      title: S.baccarat.menu.title,
      description: S.baccarat.menu.description,
      icon: 'cards',
      children: [
        {
          id: 'simulation',
          title: S.baccarat.simulation.title,
          description: S.baccarat.simulation.description,
          icon: 'play',
          exercise: 'baccarat-simulation',
        },
        {
          id: 'reference',
          title: S.baccarat.reference.title,
          description: S.baccarat.reference.description,
          icon: 'book',
          view: 'baccarat-reference',
        },
      ],
    },
  ],
};
