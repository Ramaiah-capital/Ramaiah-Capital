import { PageHero } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function Gallery() {
  useSeo("Gallery | Ramaiah Capital", "Photo gallery of Ramaiah Capital.");
  
  // Get dynamic images from admin with force update
  const { images, updateTrigger } = useContent();
  
  // Use gallery images from admin or fallback to defaults
  const galleryImages = images.gallery && images.gallery.length > 0 
    ? images.gallery.map((src, index) => ({ src, alt: `Gallery image ${index + 1}` }))
    : [
        { src: "/assets/gallery_1.jpg", alt: "Gallery image 1" },
        { src: "/assets/gallery_2.jpg", alt: "Gallery image 2" },
        { src: "/assets/gallery_3.jpg", alt: "Gallery image 3" },
      ];
  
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
