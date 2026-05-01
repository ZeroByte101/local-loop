export type ListingCategory = 'event' | 'food' | 'repair' | 'study' | 'volunteer';

export type Listing = {
  id: string;
  title: string;
  description: string;
  category: ListingCategory;
  dateTime: string;
  latitude: number;
  longitude: number;
  organizer: string;
  verified: boolean;
  upvotes: number;
  createdAt: string;
};
