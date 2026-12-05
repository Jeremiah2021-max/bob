import { CreateUserData, UpdateUserData, DeleteUserData, GetUserData, ListUsersData, CreateCategoryData, UpdateCategoryData, DeleteCategoryData, GetCategoryData, ListCategoriesData, CreateServiceData, UpdateServiceData, DeleteServiceData, GetServiceData, ListServicesData, CreateBookingData, UpdateBookingData, DeleteBookingData, GetBookingData, ListMyBookingsData, CreateReviewData, UpdateReviewData, DeleteReviewData, GetReviewData, ListReviewsData } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateUser(options?: useDataConnectMutationOptions<CreateUserData, FirebaseError, void>): UseDataConnectMutationResult<CreateUserData, undefined>;
export function useCreateUser(dc: DataConnect, options?: useDataConnectMutationOptions<CreateUserData, FirebaseError, void>): UseDataConnectMutationResult<CreateUserData, undefined>;

export function useUpdateUser(options?: useDataConnectMutationOptions<UpdateUserData, FirebaseError, void>): UseDataConnectMutationResult<UpdateUserData, undefined>;
export function useUpdateUser(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateUserData, FirebaseError, void>): UseDataConnectMutationResult<UpdateUserData, undefined>;

export function useDeleteUser(options?: useDataConnectMutationOptions<DeleteUserData, FirebaseError, void>): UseDataConnectMutationResult<DeleteUserData, undefined>;
export function useDeleteUser(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteUserData, FirebaseError, void>): UseDataConnectMutationResult<DeleteUserData, undefined>;

export function useGetUser(options?: useDataConnectQueryOptions<GetUserData>): UseDataConnectQueryResult<GetUserData, undefined>;
export function useGetUser(dc: DataConnect, options?: useDataConnectQueryOptions<GetUserData>): UseDataConnectQueryResult<GetUserData, undefined>;

export function useListUsers(options?: useDataConnectQueryOptions<ListUsersData>): UseDataConnectQueryResult<ListUsersData, undefined>;
export function useListUsers(dc: DataConnect, options?: useDataConnectQueryOptions<ListUsersData>): UseDataConnectQueryResult<ListUsersData, undefined>;

export function useCreateCategory(options?: useDataConnectMutationOptions<CreateCategoryData, FirebaseError, void>): UseDataConnectMutationResult<CreateCategoryData, undefined>;
export function useCreateCategory(dc: DataConnect, options?: useDataConnectMutationOptions<CreateCategoryData, FirebaseError, void>): UseDataConnectMutationResult<CreateCategoryData, undefined>;

export function useUpdateCategory(options?: useDataConnectMutationOptions<UpdateCategoryData, FirebaseError, void>): UseDataConnectMutationResult<UpdateCategoryData, undefined>;
export function useUpdateCategory(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateCategoryData, FirebaseError, void>): UseDataConnectMutationResult<UpdateCategoryData, undefined>;

export function useDeleteCategory(options?: useDataConnectMutationOptions<DeleteCategoryData, FirebaseError, void>): UseDataConnectMutationResult<DeleteCategoryData, undefined>;
export function useDeleteCategory(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteCategoryData, FirebaseError, void>): UseDataConnectMutationResult<DeleteCategoryData, undefined>;

export function useGetCategory(options?: useDataConnectQueryOptions<GetCategoryData>): UseDataConnectQueryResult<GetCategoryData, undefined>;
export function useGetCategory(dc: DataConnect, options?: useDataConnectQueryOptions<GetCategoryData>): UseDataConnectQueryResult<GetCategoryData, undefined>;

export function useListCategories(options?: useDataConnectQueryOptions<ListCategoriesData>): UseDataConnectQueryResult<ListCategoriesData, undefined>;
export function useListCategories(dc: DataConnect, options?: useDataConnectQueryOptions<ListCategoriesData>): UseDataConnectQueryResult<ListCategoriesData, undefined>;

export function useCreateService(options?: useDataConnectMutationOptions<CreateServiceData, FirebaseError, void>): UseDataConnectMutationResult<CreateServiceData, undefined>;
export function useCreateService(dc: DataConnect, options?: useDataConnectMutationOptions<CreateServiceData, FirebaseError, void>): UseDataConnectMutationResult<CreateServiceData, undefined>;

export function useUpdateService(options?: useDataConnectMutationOptions<UpdateServiceData, FirebaseError, void>): UseDataConnectMutationResult<UpdateServiceData, undefined>;
export function useUpdateService(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateServiceData, FirebaseError, void>): UseDataConnectMutationResult<UpdateServiceData, undefined>;

export function useDeleteService(options?: useDataConnectMutationOptions<DeleteServiceData, FirebaseError, void>): UseDataConnectMutationResult<DeleteServiceData, undefined>;
export function useDeleteService(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteServiceData, FirebaseError, void>): UseDataConnectMutationResult<DeleteServiceData, undefined>;

export function useGetService(options?: useDataConnectQueryOptions<GetServiceData>): UseDataConnectQueryResult<GetServiceData, undefined>;
export function useGetService(dc: DataConnect, options?: useDataConnectQueryOptions<GetServiceData>): UseDataConnectQueryResult<GetServiceData, undefined>;

export function useListServices(options?: useDataConnectQueryOptions<ListServicesData>): UseDataConnectQueryResult<ListServicesData, undefined>;
export function useListServices(dc: DataConnect, options?: useDataConnectQueryOptions<ListServicesData>): UseDataConnectQueryResult<ListServicesData, undefined>;

export function useCreateBooking(options?: useDataConnectMutationOptions<CreateBookingData, FirebaseError, void>): UseDataConnectMutationResult<CreateBookingData, undefined>;
export function useCreateBooking(dc: DataConnect, options?: useDataConnectMutationOptions<CreateBookingData, FirebaseError, void>): UseDataConnectMutationResult<CreateBookingData, undefined>;

export function useUpdateBooking(options?: useDataConnectMutationOptions<UpdateBookingData, FirebaseError, void>): UseDataConnectMutationResult<UpdateBookingData, undefined>;
export function useUpdateBooking(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateBookingData, FirebaseError, void>): UseDataConnectMutationResult<UpdateBookingData, undefined>;

export function useDeleteBooking(options?: useDataConnectMutationOptions<DeleteBookingData, FirebaseError, void>): UseDataConnectMutationResult<DeleteBookingData, undefined>;
export function useDeleteBooking(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteBookingData, FirebaseError, void>): UseDataConnectMutationResult<DeleteBookingData, undefined>;

export function useGetBooking(options?: useDataConnectQueryOptions<GetBookingData>): UseDataConnectQueryResult<GetBookingData, undefined>;
export function useGetBooking(dc: DataConnect, options?: useDataConnectQueryOptions<GetBookingData>): UseDataConnectQueryResult<GetBookingData, undefined>;

export function useListMyBookings(options?: useDataConnectQueryOptions<ListMyBookingsData>): UseDataConnectQueryResult<ListMyBookingsData, undefined>;
export function useListMyBookings(dc: DataConnect, options?: useDataConnectQueryOptions<ListMyBookingsData>): UseDataConnectQueryResult<ListMyBookingsData, undefined>;

export function useCreateReview(options?: useDataConnectMutationOptions<CreateReviewData, FirebaseError, void>): UseDataConnectMutationResult<CreateReviewData, undefined>;
export function useCreateReview(dc: DataConnect, options?: useDataConnectMutationOptions<CreateReviewData, FirebaseError, void>): UseDataConnectMutationResult<CreateReviewData, undefined>;

export function useUpdateReview(options?: useDataConnectMutationOptions<UpdateReviewData, FirebaseError, void>): UseDataConnectMutationResult<UpdateReviewData, undefined>;
export function useUpdateReview(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateReviewData, FirebaseError, void>): UseDataConnectMutationResult<UpdateReviewData, undefined>;

export function useDeleteReview(options?: useDataConnectMutationOptions<DeleteReviewData, FirebaseError, void>): UseDataConnectMutationResult<DeleteReviewData, undefined>;
export function useDeleteReview(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteReviewData, FirebaseError, void>): UseDataConnectMutationResult<DeleteReviewData, undefined>;

export function useGetReview(options?: useDataConnectQueryOptions<GetReviewData>): UseDataConnectQueryResult<GetReviewData, undefined>;
export function useGetReview(dc: DataConnect, options?: useDataConnectQueryOptions<GetReviewData>): UseDataConnectQueryResult<GetReviewData, undefined>;

export function useListReviews(options?: useDataConnectQueryOptions<ListReviewsData>): UseDataConnectQueryResult<ListReviewsData, undefined>;
export function useListReviews(dc: DataConnect, options?: useDataConnectQueryOptions<ListReviewsData>): UseDataConnectQueryResult<ListReviewsData, undefined>;
