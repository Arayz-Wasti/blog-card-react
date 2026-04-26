import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

// Generate a unique client-side ID that won't collide with jsonplaceholder IDs (1-100)
// or with other client-created posts
const generateUniqueId = () => {
  return Date.now() + Math.floor(Math.random() * 10000)
}

export const api = createApi({
  reducerPath: 'api',

  tagTypes: ['Post'],

  baseQuery: fetchBaseQuery({
    baseUrl: 'https://jsonplaceholder.typicode.com/',

    // headers (auth ready)
    prepareHeaders: (headers, { getState }) => {
      // Get token from state if available (for future authentication)
      const token = getState()?.auth?.token

      if (token) {
        headers.set('authorization', `Bearer ${token}`)
      }

      headers.set('content-type', 'application/json')
      return headers
    },
  }),

  // global behavior (advanced caching control)
  keepUnusedDataFor: 30, // cache stays for 30 seconds after unmount

  endpoints: (builder) => ({

    // =========================
    // GET POSTS (QUERY) - with pagination
    // =========================
    getPosts: builder.query({
      query: ({ page = 1, limit = 10 } = {}) => `posts?_page=${page}&_limit=${limit}`,

      // caching system
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map((post) => ({ type: 'Post', id: post.id })),
              { type: 'Post', id: 'LIST' },
            ]
          : [{ type: 'Post', id: 'LIST' }],

      // transform response (data safety layer)
      transformResponse: (response, meta, args) => {
        // Add createdAt to API posts if they don't have one (for sorting consistency)
        const postsWithTimestamp = response.map((post) => ({
          ...post,
          createdAt: post.createdAt || null, // API posts won't have createdAt
        }))

        const totalCount = meta?.response?.headers?.get('x-total-count')
        return {
          data: postsWithTimestamp,
          total: totalCount ? parseInt(totalCount) : response.length,
          page: args?.page || 1,
        }
      },

      // better performance control
      keepUnusedDataFor: 60,
    }),

    // =========================
    // GET POST BY ID (for prefetching)
    // =========================
    getPostById: builder.query({
      query: (id) => `posts/${id}`,
      providesTags: (result, error, id) => [{ type: 'Post', id }],
      
      // Keep unused data for 5 minutes for post details
      keepUnusedDataFor: 300,
    }),

    // =========================
    // ADD POST (MUTATION) - with optimistic update
    // =========================
    addPost: builder.mutation({
      query: (newPost) => ({
        url: 'posts',
        method: 'POST',
        body: newPost,
      }),

      // Optimistic update - immediately update cache before API response
      // IMPORTANT: No invalidatesTags here! jsonplaceholder doesn't persist data,
      // so refetching would overwrite our optimistic cache with stale server data.
      async onQueryStarted(newPost, { dispatch, queryFulfilled }) {
        // Capture a stable unique ID ONCE before any async work
        const clientId = generateUniqueId()

        const patchResult = dispatch(
          api.util.updateQueryData('getPosts', { page: 1, limit: 10 }, (draft) => {
            // Check for duplicates by title+body to prevent re-adding the same post
            const isDuplicate = draft.data.some(
              (p) => p.title === newPost.title && p.body === newPost.body
            )
            if (isDuplicate) return

            // Add optimistic post to the beginning with client-generated ID
            draft.data.unshift({
              ...newPost,
              id: clientId,
              userId: 1,
              createdAt: new Date().toISOString(),
            })

            // Enforce 10-post limit: trim from the end
            if (draft.data.length > 10) {
              draft.data = draft.data.slice(0, 10)
            }
          })
        )

        try {
          // Wait for API to respond (jsonplaceholder returns id: 101)
          await queryFulfilled
          // We intentionally keep the client-generated ID instead of jsonplaceholder's
          // id: 101, because jsonplaceholder always returns the same ID for every POST,
          // which would cause key collisions and duplicates.
        } catch {
          // Rollback on error - remove the optimistic post
          patchResult.undo()
        }
      },

      // NO invalidatesTags here! This is critical for dummy APIs.
      // invalidatesTags would trigger a refetch, replacing our cache with
      // the original server data (which doesn't include our new post).
    }),

    // =========================
    // DELETE POST
    // =========================
    deletePost: builder.mutation({
      query: (id) => ({
        url: `posts/${id}`,
        method: 'DELETE',
      }),

      // Optimistic update for delete
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getPosts', { page: 1, limit: 10 }, (draft) => {
            const index = draft.data.findIndex(p => p.id === id)
            if (index !== -1) {
              draft.data.splice(index, 1)
            }
          })
        )

        try {
          await queryFulfilled
        } catch {
          patchResult.undo()
        }
      },

      // No invalidatesTags for delete either — same dummy API reason
    }),
  }),
})

// Export hooks
export const {
  useGetPostsQuery,
  useGetPostByIdQuery,
  useAddPostMutation,
  useDeletePostMutation,
} = api