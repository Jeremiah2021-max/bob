import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, ExecuteQueryOptions, MutationRef, MutationPromise, DataConnectSettings } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;
export const dataConnectSettings: DataConnectSettings;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface Booking_Key {
  id: UUIDString;
  __typename?: 'Booking_Key';
}

export interface Category_Key {
  id: UUIDString;
  __typename?: 'Category_Key';
}

export interface CreateBookingData {
  booking_insert: Booking_Key;
}

export interface CreateCategoryData {
  category_insert: Category_Key;
}

export interface CreateReviewData {
  review_insert: Review_Key;
}

export interface CreateServiceData {
  service_insert: Service_Key;
}

export interface CreateUserData {
  user_insert: User_Key;
}

export interface DeleteBookingData {
  booking_delete?: Booking_Key | null;
}

export interface DeleteCategoryData {
  category_delete?: Category_Key | null;
}

export interface DeleteReviewData {
  review_delete?: Review_Key | null;
}

export interface DeleteServiceData {
  service_delete?: Service_Key | null;
}

export interface DeleteUserData {
  user_delete?: User_Key | null;
}

export interface GetBookingData {
  booking?: {
    status: string;
    totalCost?: number | null;
  };
}

export interface GetCategoryData {
  category?: {
    name: string;
  };
}

export interface GetReviewData {
  review?: {
    rating: number;
    comment: string;
  };
}

export interface GetServiceData {
  service?: {
    title: string;
    price: number;
  };
}

export interface GetUserData {
  user?: {
    email: string;
    fullName: string;
  };
}

export interface ListCategoriesData {
  categories: ({
    name: string;
  })[];
}

export interface ListMyBookingsData {
  bookings: ({
    startTime: TimestampString;
    status: string;
  })[];
}

export interface ListReviewsData {
  reviews: ({
    comment: string;
    rating: number;
  })[];
}

export interface ListServicesData {
  services: ({
    title: string;
  })[];
}

export interface ListUsersData {
  users: ({
    fullName: string;
    role: string;
  })[];
}

export interface Review_Key {
  id: UUIDString;
  __typename?: 'Review_Key';
}

export interface Service_Key {
  id: UUIDString;
  __typename?: 'Service_Key';
}

export interface UpdateBookingData {
  booking_update?: Booking_Key | null;
}

export interface UpdateCategoryData {
  category_update?: Category_Key | null;
}

export interface UpdateReviewData {
  review_update?: Review_Key | null;
}

export interface UpdateServiceData {
  service_update?: Service_Key | null;
}

export interface UpdateUserData {
  user_update?: User_Key | null;
}

export interface User_Key {
  id: UUIDString;
  __typename?: 'User_Key';
}

interface CreateUserRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateUserData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateUserData, undefined>;
  operationName: string;
}
export const createUserRef: CreateUserRef;

export function createUser(): MutationPromise<CreateUserData, undefined>;
export function createUser(dc: DataConnect): MutationPromise<CreateUserData, undefined>;

interface UpdateUserRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<UpdateUserData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<UpdateUserData, undefined>;
  operationName: string;
}
export const updateUserRef: UpdateUserRef;

export function updateUser(): MutationPromise<UpdateUserData, undefined>;
export function updateUser(dc: DataConnect): MutationPromise<UpdateUserData, undefined>;

interface DeleteUserRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<DeleteUserData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<DeleteUserData, undefined>;
  operationName: string;
}
export const deleteUserRef: DeleteUserRef;

export function deleteUser(): MutationPromise<DeleteUserData, undefined>;
export function deleteUser(dc: DataConnect): MutationPromise<DeleteUserData, undefined>;

interface GetUserRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetUserData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetUserData, undefined>;
  operationName: string;
}
export const getUserRef: GetUserRef;

export function getUser(options?: ExecuteQueryOptions): QueryPromise<GetUserData, undefined>;
export function getUser(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetUserData, undefined>;

interface ListUsersRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListUsersData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListUsersData, undefined>;
  operationName: string;
}
export const listUsersRef: ListUsersRef;

export function listUsers(options?: ExecuteQueryOptions): QueryPromise<ListUsersData, undefined>;
export function listUsers(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListUsersData, undefined>;

interface CreateCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateCategoryData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateCategoryData, undefined>;
  operationName: string;
}
export const createCategoryRef: CreateCategoryRef;

export function createCategory(): MutationPromise<CreateCategoryData, undefined>;
export function createCategory(dc: DataConnect): MutationPromise<CreateCategoryData, undefined>;

interface UpdateCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<UpdateCategoryData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<UpdateCategoryData, undefined>;
  operationName: string;
}
export const updateCategoryRef: UpdateCategoryRef;

export function updateCategory(): MutationPromise<UpdateCategoryData, undefined>;
export function updateCategory(dc: DataConnect): MutationPromise<UpdateCategoryData, undefined>;

interface DeleteCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<DeleteCategoryData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<DeleteCategoryData, undefined>;
  operationName: string;
}
export const deleteCategoryRef: DeleteCategoryRef;

export function deleteCategory(): MutationPromise<DeleteCategoryData, undefined>;
export function deleteCategory(dc: DataConnect): MutationPromise<DeleteCategoryData, undefined>;

interface GetCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetCategoryData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetCategoryData, undefined>;
  operationName: string;
}
export const getCategoryRef: GetCategoryRef;

export function getCategory(options?: ExecuteQueryOptions): QueryPromise<GetCategoryData, undefined>;
export function getCategory(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetCategoryData, undefined>;

interface ListCategoriesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListCategoriesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListCategoriesData, undefined>;
  operationName: string;
}
export const listCategoriesRef: ListCategoriesRef;

export function listCategories(options?: ExecuteQueryOptions): QueryPromise<ListCategoriesData, undefined>;
export function listCategories(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListCategoriesData, undefined>;

interface CreateServiceRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateServiceData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateServiceData, undefined>;
  operationName: string;
}
export const createServiceRef: CreateServiceRef;

export function createService(): MutationPromise<CreateServiceData, undefined>;
export function createService(dc: DataConnect): MutationPromise<CreateServiceData, undefined>;

interface UpdateServiceRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<UpdateServiceData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<UpdateServiceData, undefined>;
  operationName: string;
}
export const updateServiceRef: UpdateServiceRef;

export function updateService(): MutationPromise<UpdateServiceData, undefined>;
export function updateService(dc: DataConnect): MutationPromise<UpdateServiceData, undefined>;

interface DeleteServiceRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<DeleteServiceData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<DeleteServiceData, undefined>;
  operationName: string;
}
export const deleteServiceRef: DeleteServiceRef;

export function deleteService(): MutationPromise<DeleteServiceData, undefined>;
export function deleteService(dc: DataConnect): MutationPromise<DeleteServiceData, undefined>;

interface GetServiceRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetServiceData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetServiceData, undefined>;
  operationName: string;
}
export const getServiceRef: GetServiceRef;

export function getService(options?: ExecuteQueryOptions): QueryPromise<GetServiceData, undefined>;
export function getService(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetServiceData, undefined>;

interface ListServicesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListServicesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListServicesData, undefined>;
  operationName: string;
}
export const listServicesRef: ListServicesRef;

export function listServices(options?: ExecuteQueryOptions): QueryPromise<ListServicesData, undefined>;
export function listServices(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListServicesData, undefined>;

interface CreateBookingRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateBookingData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateBookingData, undefined>;
  operationName: string;
}
export const createBookingRef: CreateBookingRef;

export function createBooking(): MutationPromise<CreateBookingData, undefined>;
export function createBooking(dc: DataConnect): MutationPromise<CreateBookingData, undefined>;

interface UpdateBookingRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<UpdateBookingData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<UpdateBookingData, undefined>;
  operationName: string;
}
export const updateBookingRef: UpdateBookingRef;

export function updateBooking(): MutationPromise<UpdateBookingData, undefined>;
export function updateBooking(dc: DataConnect): MutationPromise<UpdateBookingData, undefined>;

interface DeleteBookingRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<DeleteBookingData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<DeleteBookingData, undefined>;
  operationName: string;
}
export const deleteBookingRef: DeleteBookingRef;

export function deleteBooking(): MutationPromise<DeleteBookingData, undefined>;
export function deleteBooking(dc: DataConnect): MutationPromise<DeleteBookingData, undefined>;

interface GetBookingRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetBookingData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetBookingData, undefined>;
  operationName: string;
}
export const getBookingRef: GetBookingRef;

export function getBooking(options?: ExecuteQueryOptions): QueryPromise<GetBookingData, undefined>;
export function getBooking(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetBookingData, undefined>;

interface ListMyBookingsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListMyBookingsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListMyBookingsData, undefined>;
  operationName: string;
}
export const listMyBookingsRef: ListMyBookingsRef;

export function listMyBookings(options?: ExecuteQueryOptions): QueryPromise<ListMyBookingsData, undefined>;
export function listMyBookings(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListMyBookingsData, undefined>;

interface CreateReviewRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateReviewData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateReviewData, undefined>;
  operationName: string;
}
export const createReviewRef: CreateReviewRef;

export function createReview(): MutationPromise<CreateReviewData, undefined>;
export function createReview(dc: DataConnect): MutationPromise<CreateReviewData, undefined>;

interface UpdateReviewRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<UpdateReviewData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<UpdateReviewData, undefined>;
  operationName: string;
}
export const updateReviewRef: UpdateReviewRef;

export function updateReview(): MutationPromise<UpdateReviewData, undefined>;
export function updateReview(dc: DataConnect): MutationPromise<UpdateReviewData, undefined>;

interface DeleteReviewRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<DeleteReviewData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<DeleteReviewData, undefined>;
  operationName: string;
}
export const deleteReviewRef: DeleteReviewRef;

export function deleteReview(): MutationPromise<DeleteReviewData, undefined>;
export function deleteReview(dc: DataConnect): MutationPromise<DeleteReviewData, undefined>;

interface GetReviewRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetReviewData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetReviewData, undefined>;
  operationName: string;
}
export const getReviewRef: GetReviewRef;

export function getReview(options?: ExecuteQueryOptions): QueryPromise<GetReviewData, undefined>;
export function getReview(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetReviewData, undefined>;

interface ListReviewsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListReviewsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListReviewsData, undefined>;
  operationName: string;
}
export const listReviewsRef: ListReviewsRef;

export function listReviews(options?: ExecuteQueryOptions): QueryPromise<ListReviewsData, undefined>;
export function listReviews(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListReviewsData, undefined>;

