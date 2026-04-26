import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export const api = createApi({
  reducerPath: 'api',

  tagTypes: ['Post', 'Draft'], // enables cache invalidation system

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
      providesTags: (result, error, { page }) =>
        result?.data
          ? [
              ...result.data.map((post) => ({ type: 'Post', id: post.id })),
              { type: 'Post', id: `LIST-${page}` },
              { type: 'Post', id: 'LIST' },
            ]
          : [{ type: 'Post', id: 'LIST' }],

      // transform response (data safety layer)
      transformResponse: (response, meta, args) => {
        // Return both data and total count from response headers
        const totalCount = meta?.response?.headers?.get('x-total-count')
        return {
          data: response,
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
      async onQueryStarted(newPost, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getPosts', { page: 1, limit: 10 }, (draft) => {
            // Add optimistic post to the beginning
            draft.data.unshift({
              ...newPost,
              id: Date.now(), // Temporary ID
              userId: 1,
            })
          })
        )

        try {
          const { data } = await queryFulfilled
          // Update with real ID from server
          dispatch(
            api.util.updateQueryData('getPosts', { page: 1, limit: 10 }, (draft) => {
              const index = draft.data.findIndex(p => p.id === Date.now())
              if (index !== -1) {
                draft.data[index] = data
              }
            })
          )
        } catch {
          // Rollback on error
          patchResult.undo()
        }
      },

      // auto refetch related queries
      invalidatesTags: [{ type: 'Post', id: 'LIST' }],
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

      invalidatesTags: (result, error, id) => [
        { type: 'Post', id },
        { type: 'Post', id: 'LIST' },
      ],
    }),

    // =========================
    // AUTOSAVE DRAFT (MUTATION)
    // =========================
    autosaveDraft: builder.mutation({
      query: (draft) => ({
        url: 'posts',
        method: 'POST',
        body: { ...draft, isDraft: true },
      }),

      // Don't invalidate the posts list - just save silently
      invalidatesTags: [{ type: 'Draft', id: 'CURRENT' }],
    }),
  }),
})

// Export hooks with optimized selectors
export const {
  useGetPostsQuery,
  useGetPostByIdQuery,
  useAddPostMutation,
  useDeletePostMutation,
  useAutosaveDraftMutation,
} = api