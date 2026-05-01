import { Listing } from './types';

export const seedListings: Listing[] = [
  {
    id: '1',
    title: 'Happening Now: Community Repair Circle',
    description: 'Bring a fan, mixer, or bicycle and we will help diagnose it together.',
    category: 'repair',
    dateTime: new Date().toISOString(),
    latitude: 40.7128,
    longitude: -74.006,
    organizer: 'Local Loop Team',
    verified: true,
    upvotes: 18,
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    title: 'Study Sprint at the Library',
    description: 'Two-hour focus session with silent desks and whiteboard check-ins.',
    category: 'study',
    dateTime: new Date(Date.now() + 1000 * 60 * 60 * 3).toISOString(),
    latitude: 40.7138,
    longitude: -74.0006,
    organizer: 'Nadia',
    verified: true,
    upvotes: 12,
    createdAt: new Date().toISOString()
  },
  {
    id: '3',
    title: 'Weekend Food Swap',
    description: 'Neighbors are sharing home-cooked dishes and pantry extras.',
    category: 'food',
    dateTime: new Date(Date.now() + 1000 * 60 * 60 * 28).toISOString(),
    latitude: 40.71,
    longitude: -74.01,
    organizer: 'Asha',
    verified: false,
    upvotes: 8,
    createdAt: new Date().toISOString()
  },
  {
    id: '4',
    title: 'Volunteer: Beach Cleanup',
    description: 'One-hour cleanup near the promenade. Bags and gloves provided.',
    category: 'volunteer',
    dateTime: new Date(Date.now() + 1000 * 60 * 60 * 50).toISOString(),
    latitude: 40.716,
    longitude: -74.002,
    organizer: 'Green Circle',
    verified: true,
    upvotes: 24,
    createdAt: new Date().toISOString()
  }
];
