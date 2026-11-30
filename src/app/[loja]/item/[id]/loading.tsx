import { AppLoading } from '@/components/membros/app/app-loading'
import { LessonSkeleton } from '@/components/membros/skeletons'

export default function Loading() {
  return <AppLoading><LessonSkeleton /></AppLoading>
}
