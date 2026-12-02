import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PostCard } from '@/features/post/components/post-card'
import { PostSearchForm } from '@/features/post/components/post-search-form'
import { trending } from '@/lib/mock-nearby'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { getPostById } from '../api/post-api'
import { postKeys } from '../api/post-queries'
import { Spinner } from '@/components/ui/spinner'
import { getCommentsByPostId } from '../api/comment-api'
import { CommentSection } from '../components/comment-section'

type PostDetailLocationState = {
  from?: string
  fromMap?: boolean
} | null

export default function PostDetail() {
  const { postId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = (location.state as PostDetailLocationState) ?? null
  const isFromMap = Boolean(locationState?.fromMap && locationState?.from)
  const backUrl = isFromMap && locationState?.from ? locationState.from : '/'
  const backLabel = isFromMap ? 'Quay lại bản đồ' : 'Quay lại bảng tin'

  const postQuery = useQuery({
    queryKey: postKeys.detail(postId ?? ''),
    queryFn: () => getPostById(postId as string),
    enabled: Boolean(postId),
    retry: false,
  })
  const commentCount = postQuery.data?.commentCount ?? 0
  const commentQuery = useInfiniteQuery({
    queryKey: ['post-comments', postId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      return getCommentsByPostId({ postId: postId as string, limit: 5, cursor: pageParam })
    },
    getNextPageParam: (lastPage) => lastPage?.page?.nextCursor || undefined,
    enabled: Boolean(postId) && commentCount > 0,
  })

  if (postQuery.isPending) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
        <div className="flex items-center justify-center">
          <Spinner className="size-10 text-primary" />
        </div>
      </section>
    )
  }
  const selectedPost = postQuery.data
  const isUnavailableError =
    postQuery.isError &&
    isAxiosError(postQuery.error) &&
    (postQuery.error.response?.status === 404 || postQuery.error.response?.status === 403)

  if (isUnavailableError || (!postQuery.isError && !selectedPost)) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <h1 className="text-lg font-semibold">Nội dung không khả dụng</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Bài viết này hiện không khả dụng.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate(-1)}>
            Quay lại
          </Button>
        </div>
      </div>
    )
  }

  if (postQuery.isError) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <div role="alert" className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-sm text-destructive">
            {isAxiosError<{ message?: string }>(postQuery.error)
              ? postQuery.error.response?.data?.message ||
                postQuery.error.message ||
                'Không thể tải thông tin bài viết.'
              : postQuery.error instanceof Error
                ? postQuery.error.message
                : 'Không thể tải thông tin bài viết.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void postQuery.refetch()}
          >
            Thử lại
          </Button>
        </div>
      </div>
    )
  }

  if (!selectedPost) {
    return null
  }

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:px-10 lg:py-8">
      <section className="min-w-0">
        <Button render={<Link to={backUrl} />} nativeButton={false} variant="ghost" className="mb-5">
          <ArrowLeft data-icon="inline-start" /> {backLabel}
        </Button>
        <PostCard
          post={{
            ...selectedPost,
            likeCount: selectedPost.likeCount ?? 0,
            commentCount: selectedPost.commentCount ?? 0,
          }}
        />
        <CommentSection
          commentCount={commentCount}
          commentQuery={commentQuery}
          postId={selectedPost.id}
        />
      </section>

      <aside className="hidden flex-col gap-5 lg:flex lg:pt-[76px]">
        <PostSearchForm />
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-5 font-semibold">Xu hướng gần bạn</h2>
          {trending.map((item) => (
            <Link key={item.tag} to="/explore" className="mb-4 block text-left">
              <p className="text-sm font-semibold">{item.tag}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.posts.toLocaleString()} bài viết · {item.location}
              </p>
            </Link>
          ))}
        </section>
      </aside>
    </div>
  )
}
