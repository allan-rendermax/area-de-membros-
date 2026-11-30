import { AppLoading } from '@/components/membros/app/app-loading'
import { ShelfSkeleton } from '@/components/membros/skeletons'

export default function Loading() {
  return <AppLoading><ShelfSkeleton /></AppLoading>
}
