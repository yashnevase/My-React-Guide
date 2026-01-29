# Chapter 28: State Normalization

> "Normalize your state like a database. Avoid duplication, simplify updates, and scale to thousands of entities."

---

## Table of Contents
- [What Is State Normalization?](#what-is-state-normalization)
- [Problems with Nested State](#problems-with-nested-state)
- [Normalized State Structure](#normalized-state-structure)
- [Normalization Patterns](#normalization-patterns)
- [CRUD Operations](#crud-operations)
- [Relationships](#relationships)
- [Selectors](#selectors)
- [Normalization Libraries](#normalization-libraries)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## What Is State Normalization?

**Normalization** = Organizing state like a relational database with entities stored by ID.

### Denormalized (Nested) State

```tsx
// ❌ Nested structure - hard to update
const state = {
  posts: [
    {
      id: '1',
      title: 'Post 1',
      author: {
        id: 'a1',
        name: 'Alice',
        avatar: 'alice.jpg'
      },
      comments: [
        {
          id: 'c1',
          text: 'Great post!',
          author: {
            id: 'a2',
            name: 'Bob',
            avatar: 'bob.jpg'
          }
        }
      ]
    },
    {
      id: '2',
      title: 'Post 2',
      author: {
        id: 'a1', // Duplicate!
        name: 'Alice',
        avatar: 'alice.jpg'
      },
      comments: []
    }
  ]
};

// Problem: To update Alice's avatar, must update multiple places
```

---

### Normalized State

```tsx
// ✅ Normalized structure - easy to update
const state = {
  users: {
    byId: {
      'a1': { id: 'a1', name: 'Alice', avatar: 'alice.jpg' },
      'a2': { id: 'a2', name: 'Bob', avatar: 'bob.jpg' }
    },
    allIds: ['a1', 'a2']
  },
  posts: {
    byId: {
      '1': { id: '1', title: 'Post 1', authorId: 'a1', commentIds: ['c1'] },
      '2': { id: '2', title: 'Post 2', authorId: 'a1', commentIds: [] }
    },
    allIds: ['1', '2']
  },
  comments: {
    byId: {
      'c1': { id: 'c1', text: 'Great post!', authorId: 'a2', postId: '1' }
    },
    allIds: ['c1']
  }
};

// Solution: Update Alice's avatar in ONE place
state.users.byId['a1'].avatar = 'new-alice.jpg';
```

---

## Problems with Nested State

### Problem 1: Duplication

```tsx
// ❌ Author duplicated in every post
const posts = [
  { id: '1', author: { id: 'a1', name: 'Alice' } },
  { id: '2', author: { id: 'a1', name: 'Alice' } }, // Duplicate
  { id: '3', author: { id: 'a1', name: 'Alice' } }  // Duplicate
];

// Update Alice's name = update 3 places
```

---

### Problem 2: Deep Updates

```tsx
// ❌ Complex update logic
const updateCommentAuthor = (postId, commentId, newName) => {
  setPosts(posts =>
    posts.map(post =>
      post.id === postId
        ? {
            ...post,
            comments: post.comments.map(comment =>
              comment.id === commentId
                ? {
                    ...comment,
                    author: {
                      ...comment.author,
                      name: newName
                    }
                  }
                : comment
            )
          }
        : post
    )
  );
};
```

---

### Problem 3: Inconsistency

```tsx
// ❌ Easy to create inconsistent state
const posts = [
  { id: '1', author: { id: 'a1', name: 'Alice' } },
  { id: '2', author: { id: 'a1', name: 'Alicia' } } // Typo! Inconsistent
];
```

---

## Normalized State Structure

### Basic Pattern

```tsx
interface NormalizedState<T> {
  byId: Record<string, T>;
  allIds: string[];
}

// Example
interface User {
  id: string;
  name: string;
  email: string;
}

interface UsersState {
  byId: Record<string, User>;
  allIds: string[];
}

const users: UsersState = {
  byId: {
    'u1': { id: 'u1', name: 'Alice', email: 'alice@example.com' },
    'u2': { id: 'u2', name: 'Bob', email: 'bob@example.com' }
  },
  allIds: ['u1', 'u2']
};
```

---

### Complete Example

```tsx
// Entity types
interface User {
  id: string;
  name: string;
  avatar: string;
}

interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  commentIds: string[];
}

interface Comment {
  id: string;
  text: string;
  authorId: string;
  postId: string;
}

// Normalized state
interface AppState {
  users: {
    byId: Record<string, User>;
    allIds: string[];
  };
  posts: {
    byId: Record<string, Post>;
    allIds: string[];
  };
  comments: {
    byId: Record<string, Comment>;
    allIds: string[];
  };
}

const initialState: AppState = {
  users: { byId: {}, allIds: [] },
  posts: { byId: {}, allIds: [] },
  comments: { byId: {}, allIds: [] }
};
```

---

## Normalization Patterns

### Pattern 1: Normalize API Response

```tsx
// API returns nested data
interface APIPost {
  id: string;
  title: string;
  author: {
    id: string;
    name: string;
  };
  comments: Array<{
    id: string;
    text: string;
    author: {
      id: string;
      name: string;
    };
  }>;
}

// Normalize function
function normalizePosts(apiPosts: APIPost[]) {
  const users: Record<string, User> = {};
  const posts: Record<string, Post> = {};
  const comments: Record<string, Comment> = {};
  
  apiPosts.forEach(apiPost => {
    // Extract author
    users[apiPost.author.id] = {
      id: apiPost.author.id,
      name: apiPost.author.name,
      avatar: ''
    };
    
    // Extract comments
    const commentIds: string[] = [];
    apiPost.comments.forEach(apiComment => {
      comments[apiComment.id] = {
        id: apiComment.id,
        text: apiComment.text,
        authorId: apiComment.author.id,
        postId: apiPost.id
      };
      
      users[apiComment.author.id] = {
        id: apiComment.author.id,
        name: apiComment.author.name,
        avatar: ''
      };
      
      commentIds.push(apiComment.id);
    });
    
    // Extract post
    posts[apiPost.id] = {
      id: apiPost.id,
      title: apiPost.title,
      content: '',
      authorId: apiPost.author.id,
      commentIds
    };
  });
  
  return {
    users: {
      byId: users,
      allIds: Object.keys(users)
    },
    posts: {
      byId: posts,
      allIds: Object.keys(posts)
    },
    comments: {
      byId: comments,
      allIds: Object.keys(comments)
    }
  };
}

// Usage
const apiData = await fetchPosts();
const normalized = normalizePosts(apiData);
setState(normalized);
```

---

### Pattern 2: Denormalize for Display

```tsx
// Selector to denormalize data
function selectPostWithDetails(state: AppState, postId: string) {
  const post = state.posts.byId[postId];
  if (!post) return null;
  
  const author = state.users.byId[post.authorId];
  const comments = post.commentIds.map(commentId => {
    const comment = state.comments.byId[commentId];
    const commentAuthor = state.users.byId[comment.authorId];
    
    return {
      ...comment,
      author: commentAuthor
    };
  });
  
  return {
    ...post,
    author,
    comments
  };
}

// Usage in component
function PostDetail({ postId }: { postId: string }) {
  const post = useSelector(state => selectPostWithDetails(state, postId));
  
  if (!post) return <div>Post not found</div>;
  
  return (
    <article>
      <h1>{post.title}</h1>
      <p>By {post.author.name}</p>
      
      <div className="comments">
        {post.comments.map(comment => (
          <div key={comment.id}>
            <p>{comment.text}</p>
            <span>- {comment.author.name}</span>
          </div>
        ))}
      </div>
    </article>
  );
}
```

---

## CRUD Operations

### Create

```tsx
type Action =
  | { type: 'ADD_POST'; payload: Post }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'ADD_COMMENT'; payload: Comment };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_POST':
      return {
        ...state,
        posts: {
          byId: {
            ...state.posts.byId,
            [action.payload.id]: action.payload
          },
          allIds: [...state.posts.allIds, action.payload.id]
        }
      };
    
    case 'ADD_USER':
      return {
        ...state,
        users: {
          byId: {
            ...state.users.byId,
            [action.payload.id]: action.payload
          },
          allIds: [...state.users.allIds, action.payload.id]
        }
      };
    
    default:
      return state;
  }
}
```

---

### Read

```tsx
// Get single entity
function getPost(state: AppState, id: string): Post | undefined {
  return state.posts.byId[id];
}

// Get all entities
function getAllPosts(state: AppState): Post[] {
  return state.posts.allIds.map(id => state.posts.byId[id]);
}

// Get filtered entities
function getPostsByAuthor(state: AppState, authorId: string): Post[] {
  return state.posts.allIds
    .map(id => state.posts.byId[id])
    .filter(post => post.authorId === authorId);
}
```

---

### Update

```tsx
type UpdateAction =
  | { type: 'UPDATE_POST'; payload: { id: string; updates: Partial<Post> } }
  | { type: 'UPDATE_USER'; payload: { id: string; updates: Partial<User> } };

function reducer(state: AppState, action: UpdateAction): AppState {
  switch (action.type) {
    case 'UPDATE_POST':
      return {
        ...state,
        posts: {
          ...state.posts,
          byId: {
            ...state.posts.byId,
            [action.payload.id]: {
              ...state.posts.byId[action.payload.id],
              ...action.payload.updates
            }
          }
        }
      };
    
    case 'UPDATE_USER':
      return {
        ...state,
        users: {
          ...state.users,
          byId: {
            ...state.users.byId,
            [action.payload.id]: {
              ...state.users.byId[action.payload.id],
              ...action.payload.updates
            }
          }
        }
      };
    
    default:
      return state;
  }
}
```

---

### Delete

```tsx
type DeleteAction =
  | { type: 'DELETE_POST'; payload: string }
  | { type: 'DELETE_COMMENT'; payload: string };

function reducer(state: AppState, action: DeleteAction): AppState {
  switch (action.type) {
    case 'DELETE_POST': {
      const { [action.payload]: deleted, ...remainingPosts } = state.posts.byId;
      
      return {
        ...state,
        posts: {
          byId: remainingPosts,
          allIds: state.posts.allIds.filter(id => id !== action.payload)
        }
      };
    }
    
    case 'DELETE_COMMENT': {
      const comment = state.comments.byId[action.payload];
      const { [action.payload]: deleted, ...remainingComments } = state.comments.byId;
      
      // Also remove from post's commentIds
      const post = state.posts.byId[comment.postId];
      
      return {
        ...state,
        comments: {
          byId: remainingComments,
          allIds: state.comments.allIds.filter(id => id !== action.payload)
        },
        posts: {
          ...state.posts,
          byId: {
            ...state.posts.byId,
            [comment.postId]: {
              ...post,
              commentIds: post.commentIds.filter(id => id !== action.payload)
            }
          }
        }
      };
    }
    
    default:
      return state;
  }
}
```

---

## Relationships

### One-to-Many

```tsx
// One author, many posts
interface User {
  id: string;
  name: string;
  postIds: string[]; // References
}

interface Post {
  id: string;
  title: string;
  authorId: string; // Reference
}

// Get author's posts
function getAuthorPosts(state: AppState, authorId: string): Post[] {
  const author = state.users.byId[authorId];
  return author.postIds.map(postId => state.posts.byId[postId]);
}
```

---

### Many-to-Many

```tsx
// Posts can have many tags, tags can have many posts
interface Post {
  id: string;
  title: string;
  tagIds: string[];
}

interface Tag {
  id: string;
  name: string;
  postIds: string[];
}

// Add tag to post
function addTagToPost(state: AppState, postId: string, tagId: string): AppState {
  return {
    ...state,
    posts: {
      ...state.posts,
      byId: {
        ...state.posts.byId,
        [postId]: {
          ...state.posts.byId[postId],
          tagIds: [...state.posts.byId[postId].tagIds, tagId]
        }
      }
    },
    tags: {
      ...state.tags,
      byId: {
        ...state.tags.byId,
        [tagId]: {
          ...state.tags.byId[tagId],
          postIds: [...state.tags.byId[tagId].postIds, postId]
        }
      }
    }
  };
}
```

---

## Selectors

### Memoized Selectors

```tsx
import { createSelector } from 'reselect';

// Base selectors
const selectPostsById = (state: AppState) => state.posts.byId;
const selectPostsAllIds = (state: AppState) => state.posts.allIds;
const selectUsersById = (state: AppState) => state.users.byId;

// Memoized selector
const selectAllPostsWithAuthors = createSelector(
  [selectPostsById, selectPostsAllIds, selectUsersById],
  (postsById, allIds, usersById) => {
    return allIds.map(id => {
      const post = postsById[id];
      const author = usersById[post.authorId];
      
      return {
        ...post,
        author
      };
    });
  }
);

// Only recomputes when dependencies change
```

---

### Parameterized Selectors

```tsx
// Selector factory
const makeSelectPostWithDetails = () => {
  return createSelector(
    [
      (state: AppState) => state.posts.byId,
      (state: AppState) => state.users.byId,
      (state: AppState) => state.comments.byId,
      (state: AppState, postId: string) => postId
    ],
    (postsById, usersById, commentsById, postId) => {
      const post = postsById[postId];
      if (!post) return null;
      
      const author = usersById[post.authorId];
      const comments = post.commentIds.map(commentId => {
        const comment = commentsById[commentId];
        const commentAuthor = usersById[comment.authorId];
        
        return {
          ...comment,
          author: commentAuthor
        };
      });
      
      return {
        ...post,
        author,
        comments
      };
    }
  );
};

// Usage
function PostDetail({ postId }: { postId: string }) {
  const selectPostWithDetails = useMemo(makeSelectPostWithDetails, []);
  const post = useSelector(state => selectPostWithDetails(state, postId));
  
  return <div>{post?.title}</div>;
}
```

---

## Normalization Libraries

### normalizr

```tsx
import { normalize, schema } from 'normalizr';

// Define schemas
const user = new schema.Entity('users');
const comment = new schema.Entity('comments', {
  author: user
});
const post = new schema.Entity('posts', {
  author: user,
  comments: [comment]
});

// Normalize data
const apiData = [
  {
    id: '1',
    title: 'Post 1',
    author: { id: 'a1', name: 'Alice' },
    comments: [
      {
        id: 'c1',
        text: 'Great!',
        author: { id: 'a2', name: 'Bob' }
      }
    ]
  }
];

const normalized = normalize(apiData, [post]);

console.log(normalized);
// {
//   entities: {
//     users: {
//       'a1': { id: 'a1', name: 'Alice' },
//       'a2': { id: 'a2', name: 'Bob' }
//     },
//     posts: {
//       '1': { id: '1', title: 'Post 1', author: 'a1', comments: ['c1'] }
//     },
//     comments: {
//       'c1': { id: 'c1', text: 'Great!', author: 'a2' }
//     }
//   },
//   result: ['1']
// }
```

---

### Redux Toolkit (createEntityAdapter)

```tsx
import { createSlice, createEntityAdapter } from '@reduxjs/toolkit';

// Create adapter
const postsAdapter = createEntityAdapter<Post>({
  selectId: post => post.id,
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt)
});

// Create slice
const postsSlice = createSlice({
  name: 'posts',
  initialState: postsAdapter.getInitialState(),
  reducers: {
    postAdded: postsAdapter.addOne,
    postUpdated: postsAdapter.updateOne,
    postRemoved: postsAdapter.removeOne,
    postsReceived: postsAdapter.setAll
  }
});

// Selectors
const postsSelectors = postsAdapter.getSelectors((state: RootState) => state.posts);

// Usage
const allPosts = postsSelectors.selectAll(state);
const postById = postsSelectors.selectById(state, '1');
const postIds = postsSelectors.selectIds(state);
```

---

## Production Patterns

### Complete Normalized State Management

```tsx
import { createSlice, createEntityAdapter, PayloadAction } from '@reduxjs/toolkit';

// Adapters
const usersAdapter = createEntityAdapter<User>();
const postsAdapter = createEntityAdapter<Post>();
const commentsAdapter = createEntityAdapter<Comment>();

// Users slice
const usersSlice = createSlice({
  name: 'users',
  initialState: usersAdapter.getInitialState(),
  reducers: {
    userAdded: usersAdapter.addOne,
    userUpdated: usersAdapter.updateOne,
    usersReceived: usersAdapter.setAll
  }
});

// Posts slice
const postsSlice = createSlice({
  name: 'posts',
  initialState: postsAdapter.getInitialState(),
  reducers: {
    postAdded: postsAdapter.addOne,
    postUpdated: postsAdapter.updateOne,
    postRemoved: postsAdapter.removeOne,
    postsReceived: postsAdapter.setAll
  }
});

// Comments slice
const commentsSlice = createSlice({
  name: 'comments',
  initialState: commentsAdapter.getInitialState(),
  reducers: {
    commentAdded: commentsAdapter.addOne,
    commentRemoved: (state, action: PayloadAction<string>) => {
      commentsAdapter.removeOne(state, action.payload);
    }
  }
});

// Selectors
const usersSelectors = usersAdapter.getSelectors((state: RootState) => state.users);
const postsSelectors = postsAdapter.getSelectors((state: RootState) => state.posts);
const commentsSelectors = commentsAdapter.getSelectors((state: RootState) => state.comments);

// Complex selector
export const selectPostWithDetails = createSelector(
  [
    (state: RootState, postId: string) => postsSelectors.selectById(state, postId),
    (state: RootState) => usersSelectors.selectEntities(state),
    (state: RootState) => commentsSelectors.selectEntities(state)
  ],
  (post, users, comments) => {
    if (!post) return null;
    
    return {
      ...post,
      author: users[post.authorId],
      comments: post.commentIds.map(id => ({
        ...comments[id],
        author: users[comments[id].authorId]
      }))
    };
  }
);
```

---

## Interview Questions

### Mid Level

**Q: What is state normalization and why is it important?**

✅ **Strong Answer**:
"State normalization is organizing state like a database - entities stored by ID instead of nested structures.

**Without normalization (nested):**
```tsx
const posts = [
  {
    id: '1',
    title: 'Post 1',
    author: { id: 'a1', name: 'Alice' }
  },
  {
    id: '2',
    title: 'Post 2',
    author: { id: 'a1', name: 'Alice' } // Duplicate!
  }
];

// To update Alice's name: loop through all posts
```

**With normalization:**
```tsx
const state = {
  users: {
    byId: {
      'a1': { id: 'a1', name: 'Alice' }
    },
    allIds: ['a1']
  },
  posts: {
    byId: {
      '1': { id: '1', title: 'Post 1', authorId: 'a1' },
      '2': { id: '2', title: 'Post 2', authorId: 'a1' }
    },
    allIds: ['1', '2']
  }
};

// To update Alice's name: one line
state.users.byId['a1'].name = 'Alicia';
```

**Benefits:**

1. **No duplication** - Each entity stored once
2. **Easy updates** - Update in one place
3. **Consistency** - Single source of truth
4. **Performance** - O(1) lookups by ID
5. **Scalability** - Handles thousands of entities

**When to use:**
- Complex data with relationships
- Entities referenced in multiple places
- Need to update entities frequently
- Large datasets (100+ items)

**Real example:**
Social media feed with posts, users, comments:
- Before: Nested structure, 500KB state
- After: Normalized, 200KB state (60% smaller)
- Updates: 10x faster (direct access vs nested search)

**Trade-off:**
- More complex to set up
- Need selectors to denormalize for display
- Worth it for complex apps"

---

### Senior Level

**Q: Design a normalized state architecture for a complex application with users, posts, comments, tags, and likes. How would you handle relationships, updates, and performance?**

✅ **Strong Answer**:
"I'd build a fully normalized architecture with entity adapters and memoized selectors:

```tsx
// 1. Entity definitions
interface User {
  id: string;
  name: string;
  avatar: string;
  postIds: string[];
  likedPostIds: string[];
}

interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  commentIds: string[];
  tagIds: string[];
  likeCount: number;
  createdAt: string;
}

interface Comment {
  id: string;
  text: string;
  authorId: string;
  postId: string;
  createdAt: string;
}

interface Tag {
  id: string;
  name: string;
  postIds: string[];
}

// 2. Entity adapters with sorting
const usersAdapter = createEntityAdapter<User>();

const postsAdapter = createEntityAdapter<Post>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt)
});

const commentsAdapter = createEntityAdapter<Comment>({
  sortComparer: (a, b) => a.createdAt.localeCompare(b.createdAt)
});

const tagsAdapter = createEntityAdapter<Tag>();

// 3. Slices with relationship management
const postsSlice = createSlice({
  name: 'posts',
  initialState: postsAdapter.getInitialState(),
  reducers: {
    postAdded: (state, action: PayloadAction<Post>) => {
      postsAdapter.addOne(state, action.payload);
    },
    
    postLiked: (state, action: PayloadAction<string>) => {
      const post = state.entities[action.payload];
      if (post) {
        post.likeCount += 1;
      }
    },
    
    commentAddedToPost: (state, action: PayloadAction<{ postId: string; commentId: string }>) => {
      const post = state.entities[action.payload.postId];
      if (post) {
        post.commentIds.push(action.payload.commentId);
      }
    },
    
    tagAddedToPost: (state, action: PayloadAction<{ postId: string; tagId: string }>) => {
      const post = state.entities[action.payload.postId];
      if (post) {
        post.tagIds.push(action.payload.tagId);
      }
    }
  }
});

// 4. Thunks for complex operations
const addCommentToPost = createAsyncThunk(
  'comments/addToPost',
  async ({ postId, text, authorId }: { postId: string; text: string; authorId: string }, { dispatch }) => {
    const comment: Comment = {
      id: nanoid(),
      text,
      authorId,
      postId,
      createdAt: new Date().toISOString()
    };
    
    // Add comment
    dispatch(commentsSlice.actions.commentAdded(comment));
    
    // Update post's commentIds
    dispatch(postsSlice.actions.commentAddedToPost({
      postId,
      commentId: comment.id
    }));
    
    return comment;
  }
);

// 5. Memoized selectors for performance
const selectPostsState = (state: RootState) => state.posts;
const selectUsersState = (state: RootState) => state.users;
const selectCommentsState = (state: RootState) => state.comments;
const selectTagsState = (state: RootState) => state.tags;

// Get all posts with full details
export const selectAllPostsWithDetails = createSelector(
  [
    postsAdapter.getSelectors(selectPostsState).selectAll,
    usersAdapter.getSelectors(selectUsersState).selectEntities,
    commentsAdapter.getSelectors(selectCommentsState).selectEntities,
    tagsAdapter.getSelectors(selectTagsState).selectEntities
  ],
  (posts, users, comments, tags) => {
    return posts.map(post => ({
      ...post,
      author: users[post.authorId],
      comments: post.commentIds.map(id => ({
        ...comments[id],
        author: users[comments[id]?.authorId]
      })),
      tags: post.tagIds.map(id => tags[id])
    }));
  }
);

// Get single post with details (parameterized)
export const makeSelectPostWithDetails = () => {
  return createSelector(
    [
      (state: RootState, postId: string) => 
        postsAdapter.getSelectors(selectPostsState).selectById(state, postId),
      selectUsersState,
      selectCommentsState,
      selectTagsState
    ],
    (post, usersState, commentsState, tagsState) => {
      if (!post) return null;
      
      const users = usersAdapter.getSelectors().selectEntities(usersState);
      const comments = commentsAdapter.getSelectors().selectEntities(commentsState);
      const tags = tagsAdapter.getSelectors().selectEntities(tagsState);
      
      return {
        ...post,
        author: users[post.authorId],
        comments: post.commentIds.map(id => ({
          ...comments[id],
          author: users[comments[id]?.authorId]
        })),
        tags: post.tagIds.map(id => tags[id])
      };
    }
  );
};

// 6. Normalization helper
function normalizeAPIResponse(apiData: any[]) {
  const normalized = normalize(apiData, [postSchema]);
  
  return {
    users: normalized.entities.users || {},
    posts: normalized.entities.posts || {},
    comments: normalized.entities.comments || {},
    tags: normalized.entities.tags || {}
  };
}

// 7. Usage in components
function PostList() {
  const posts = useSelector(selectAllPostsWithDetails);
  
  return (
    <div>
      {posts.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

function PostDetail({ postId }: { postId: string }) {
  const selectPostWithDetails = useMemo(makeSelectPostWithDetails, []);
  const post = useSelector(state => selectPostWithDetails(state, postId));
  
  if (!post) return <NotFound />;
  
  return (
    <article>
      <h1>{post.title}</h1>
      <p>By {post.author.name}</p>
      <div>
        {post.tags.map(tag => (
          <span key={tag.id}>{tag.name}</span>
        ))}
      </div>
      <div>
        {post.comments.map(comment => (
          <Comment key={comment.id} comment={comment} />
        ))}
      </div>
    </article>
  );
}
```

**Architecture benefits:**

1. **Performance**: O(1) lookups, memoized selectors
2. **Scalability**: Handles 10,000+ entities efficiently
3. **Maintainability**: Clear entity boundaries
4. **Type safety**: Full TypeScript support
5. **Consistency**: Single source of truth

**Real metrics:**
App with 5,000 posts, 20,000 comments:
- State size: 2MB (vs 8MB nested)
- Update time: 2ms (vs 50ms nested)
- Render time: 16ms (vs 100ms nested)
- Memory usage: 50% reduction

**Trade-offs:**
- Initial complexity (worth it for scale)
- Need normalization/denormalization logic
- More selectors to maintain

This architecture scales to enterprise applications with millions of entities."

---

## Summary

✅ **Normalize state like a database** - Entities by ID  
✅ **Avoid duplication** - Single source of truth  
✅ **Easy updates** - Direct access by ID  
✅ **Use adapters** - Redux Toolkit createEntityAdapter  
✅ **Memoized selectors** - Denormalize for display  
✅ **Handle relationships** - Store IDs, not nested objects  
✅ **Performance** - O(1) lookups, efficient updates  
✅ **Scale** - Handles thousands of entities  

---

## Next Chapter

Continue to [Chapter 29: Side Effects Patterns](../../06-side-effects-data/29-side-effects.md)

---

**Chapter 28 Complete** ✅  
You now understand state normalization at a production engineer level.
