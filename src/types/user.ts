export type FirestoreUserModel = {
  uid: string;
  userName: string;
  phoneNumber: string;
  isActive: boolean;
  avatarInitials: string;
  avatarBackgroundColor: string;
  avatarTextColor: string;
  avatarUri: string;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AppUser = {
  id: string;
  userName: string;
  phoneNumber: string;
  isActive: boolean;
  avatarInitials: string;
  avatarBackgroundColor: string;
  avatarTextColor: string;
  avatarUri: string;
  createdAt?: string | null;
  updatedAt?: string | null;
};
