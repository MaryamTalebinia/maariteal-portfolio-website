import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { POSTS_PER_PAGE } from "@/lib/constants"

interface PostsPaginationProps {
  currentPage: number
  totalPages: number
  totalPosts: number
}

export function PostsPagination({ currentPage, totalPages, totalPosts }: PostsPaginationProps) {
  const startItem = (currentPage - 1) * POSTS_PER_PAGE + 1
  const endItem = Math.min(currentPage * POSTS_PER_PAGE, totalPosts)

  return (
    <nav className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4" aria-label="Pagination">
      <p className="text-sm text-muted-foreground">
        Showing <span className="font-medium">{startItem}</span> to <span className="font-medium">{endItem}</span> of{" "}
        <span className="font-medium">{totalPosts}</span> projects
      </p>

      <div className="flex items-center gap-2">
        {currentPage > 1 ? (
          <Link href={currentPage === 2 ? "/" : `/?page=${currentPage - 1}`}>
            <Button variant="outline" size="sm">
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
          </Link>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
        )}

        {/* Page numbers */}
        <div className="flex items-center gap-1">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
            // Show first, last, current, and adjacent pages
            const showPage = page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1

            if (!showPage) {
              // Show ellipsis for gaps
              if (page === 2 || page === totalPages - 1) {
                return (
                  <span key={page} className="px-2 text-muted-foreground">
                    ...
                  </span>
                )
              }
              return null
            }

            return (
              <Link key={page} href={page === 1 ? "/" : `/?page=${page}`}>
                <Button variant={page === currentPage ? "default" : "outline"} size="sm" className="w-9">
                  {page}
                </Button>
              </Link>
            )
          })}
        </div>

        {currentPage < totalPages ? (
          <Link href={`/?page=${currentPage + 1}`}>
            <Button variant="outline" size="sm">
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        )}
      </div>
    </nav>
  )
}
