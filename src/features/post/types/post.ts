import { Comment } from './comment'
import { LikePost } from './like-post'
import { Location } from './location'
import { NormalUser } from './normal-user'
import { PostMedia } from './post-media'

export interface Post {
  id: string
  author: NormalUser
  content: string
  media: PostMedia[] | null
  location: Location
  status: string
  createdAt: string
  updatedAt: string
  sharedPost: Post | null
  sharedPostUnavailable?: boolean
  likeCount: number
  commentCount: number
  shareCount: number
  isLikedByMe?: boolean
  isSavedByMe?: boolean
}

export type PostSearchItem = {
  id: string
  author: {
    id: string
    fullName: string
    avatarUrl?: string | null
  }
  content: string
  sharedPostId?: string | null
  sharedPostUnavailable?: boolean
  media?: PostMedia[] | null
  location?: {
    id?: string
    name: string
    coordinates?: {
      latitude: number
      longitude: number
    } | null
    h3Index?: string
  } | null
  status: string
  likeCount?: number
  commentCount?: number
  isLikedByMe?: boolean
  isSavedByMe?: boolean
  createdAt: string
}

export type PostCursorPage = {
  items: PostSearchItem[]
  page: {
    nextCursor?: string | null
    hasMore: boolean
  }
}

export type PostUploadSignature = {
  timestamp: number
  folder: string
  signature: string
}
