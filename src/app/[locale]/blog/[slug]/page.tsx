import { getTranslations, setRequestLocale } from "next-intl/server"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  getAllPostSlugs,
  getLivePostSlugs,
  getNextPost,
  getPostBySlug,
} from "@/lib/blog/posts"
import { siteConfig } from "@/lib/config"
import { BlogPostView } from "@/components/blog/blog-post-view"
import { JsonLd } from "@/components/shared/json-ld"

export async function generateStaticParams() {
  const paths = await getAllPostSlugs()
  return paths.map((p) => ({ slug: p.params.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  // Unknown slugs never reach the database.
  const known = await getLivePostSlugs()
  const post = known.includes(slug) ? await getPostBySlug(slug) : null
  if (!post) {
    const t = await getTranslations({ locale, namespace: "metadata.notFound" })
    return { title: t("title") }
  }

  const path = `/blog/${post.slug}`
  // The post's own thumbnail; without one, the Insights preview card
  // (blog/opengraph-image) is used. Its size isn't declared: covers are
  // 1920 × 1080 (Studio) but uploads can be any size, and a wrong size is
  // worse than none (previews read it from the file).
  const images = post.thumbnail
    ? [{ url: post.thumbnail, alt: post.title }]
    : undefined

  return {
    title: post.title,
    description: post.excerpt,
    // Articles are written in English only (for now), so /id/blog/... points
    // search engines at the English URL instead of competing with it.
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
      siteName: siteConfig.name,
      locale: "en_US",
      title: post.title,
      description: post.excerpt ?? "",
      publishedTime: post.date,
      authors: post.author ? [post.author] : [siteConfig.name],
      tags: post.tag ? [post.tag] : undefined,
      ...(images && { images }),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt ?? "",
      ...(images && { images: images.map((i) => i.url) }),
    },
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  if (!(await getLivePostSlugs()).includes(slug)) notFound()
  const post = await getPostBySlug(slug)

  if (!post) notFound()

  const next = await getNextPost(post)

  // Structured data, so search engines read the title, date and image.
  const article = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    url: `${siteConfig.url}/blog/${post.slug}`,
    image: post.thumbnail ?? `${siteConfig.url}/blog/opengraph-image`,
    author: { "@type": "Organization", name: post.author ?? siteConfig.name },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      logo: { "@type": "ImageObject", url: `${siteConfig.url}/rant-ai.png` },
    },
  }

  return (
    <>
      <JsonLd data={article} />
      <BlogPostView post={post} next={next} />
    </>
  )
}
