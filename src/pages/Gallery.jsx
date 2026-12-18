import { PageHero } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function Gallery() {
  // Get dynamic images from admin with force update
  const { images, updateTrigger } = useContent();
  
  // Use gallery images from admin or fallback to defaults
  const galleryImages = images.gallery && images.gallery.length > 0 
    ? images.gallery.map((src, index) => ({ src, alt: `Ramaiah Capital gallery image ${index + 1}` }))
    : [
        { src: "/assets/gallery_1.jpg", alt: "Ramaiah Capital gallery image 1" },
        { src: "/assets/gallery_2.jpg", alt: "Ramaiah Capital gallery image 2" },
        { src: "/assets/gallery_3.jpg", alt: "Ramaiah Capital gallery image 3" },
      ];

  useSeo("Gallery | Ramaiah Capital", "Photo gallery of Ramaiah Capital.", {
    image: galleryImages[0]?.src,
    keywords: ["Ramaiah Capital", "Gallery", "Photos", "Branches"],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ImageGallery",
      name: "Ramaiah Capital Gallery",
      image: galleryImages.map((img) => ({
        "@type": "ImageObject",
        contentUrl: img.src,
        name: img.alt,
      })),
    },
  });
  
  return (
    <>
      <PageHero title="Gallery" subtitle="A look at our branches, team and activities." crumbs={[{ label: "Gallery" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12" key={`gallery-${updateTrigger}`}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {galleryImages.map((img, index) => (
            <img
              key={`gallery-img-${index}-${updateTrigger}`}
              src={img.src}
              alt={img.alt}
              loading="lazy"
              className="w-full rounded-xl object-cover shadow-sm"
            />
          ))}
        </div>
      </section>
    </>
  );
}
