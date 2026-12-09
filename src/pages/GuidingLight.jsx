import { PageHero } from "../components/ui";
import useSeo from "../hooks/useSeo";

const sections = [
  {
    title: "Religious Service",
    body: "Dr. M.S.Ramaiah became the President of Yogi Nareyana Yateendrara Trust in the year 1979. Today, it has developed into one of the premier religious centres in Karnataka. Every year, more than 5 lakh pilgrims visit the Amara Nareyana Temple and seek the blessings of the great saint of Kaiwara, Yogi Nareyana Yateendra. Apart from these activities, the trust has been making social services by providing various schemes from the trust ie., arranging free marriages every year for about 500 couples and more than 2,000 marriages are held every year for a small sum of money of Rs.700 to the poorer section of the society.",
  },
  {
    title: "Social Service",
    body: "Dr. M.S.Ramaiah Charities Trust, through which he started helping the poor and meritorious students to come up in life. The trust has been spending every year Rs.20 to Rs.25 lakhs by way of scholarship to backward class students who are pursuing higher studies. The trust also provides financial assistance to the candidates who appear for IAS and IPS examination.",
  },
  {
    title: "Industrialist",
    body: "Some of the Industries which Dr. M.S.Ramaiah has promoted are — Kvaerner John Brown (India) Pvt Ltd, Vishnu Forge (Mysore) Ltd, M.S.R & Sons Investments Ltd, Indo Malaysian Technopolis Pvt Ltd and M.S.Ramaiah Investments & Properties Ltd.",
  },
  {
    title: "Agriculture",
    body: "He has started the M.S.Ramaiah Dairy Farm in 1950s. He developed a vast coconut plantation of 800 acres and 200 acres of Horticulture farm on Bangalore's outskirts.",
  },
  {
    title: "Journalism",
    body: "In 1956, he acquired the \u201CThainadu\u201D daily, then the oldest Kannada daily in the Mysore State. Not only he developed the daily, but also started \u201CGokula\u201D a weekly and \u201CKailasa\u201D a monthly.",
  },
  {
    title: "Awards",
    body: "Doctor of Letters, Honoris Causa, Tumkur University, posthumous. Doctor of Science, Visvesvaraya Technological University, Belgaum, posthumous.",
  },
];

function SectionTitle({ children }) {
  return (
    <h2 className="text-2xl font-bold text-[#171717] flex items-center gap-3">
      <span className="h-8 w-1.5 bg-[#e63847] rounded-full shrink-0" />
      {children}
    </h2>
  );
}

export default function GuidingLight() {
  useSeo(
    "Our Guiding Light | Ramaiah Capital",
    "The life and legacy of Dr. M.S. Ramaiah — educationist, industrialist and philanthropist."
  );
  return (
    <>
      <PageHero
        title="Our Guiding Light"
        subtitle="The life and legacy of Dr. M.S. Ramaiah — the light that guides everything we do at Ramaiah Capital."
        crumbs={[{ label: "About Us", to: "/about" }, { label: "Our Guiding Light" }]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-18">
        <div className="grid lg:grid-cols-[minmax(0,300px)_1fr] gap-8 md:gap-12 items-center">
          <div className="relative max-w-[300px] mx-auto lg:mx-0 w-full">
            <div className="absolute -top-3 -left-3 h-16 w-16 border-l-4 border-t-4 border-[#e63847] rounded-tl-xl hidden md:block" />
            <img
              src="/assets/Ramaiah.jpg"
              alt="Dr. M.S. Ramaiah"
              className="w-full rounded-2xl object-cover shadow-lg"
            />
            <div className="absolute -bottom-3 -right-3 h-16 w-16 border-r-4 border-b-4 border-[#e63847] rounded-br-xl hidden md:block" />
          </div>
          <div>
            <SectionTitle>Dr. M.S. Ramaiah</SectionTitle>
            <p className="mt-4 text-[#666] leading-relaxed text-[17px]">
              Born to poor farming parents and without opportunity to get decent education Dr. M.S Ramaiah's story is
              an inspiration to others. Unable to pursue education, trying his hand at farming in a small plot of land,
              taking up a small employment in a Government of Mysore Industrial testing laboratory and later on Mysore
              Railways he followed his father's footsteps and took up contract jobs. He supplied bricks to military
              camps during second world war and post the war moved to Kolhapur to work on Dam projects and saw success
              at last. By 1960, he was a top most engineering contractor of the State. He also successfully completed
              and got the works of Gandak Project in Bihara.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f7f7] border-y border-[#e5e5e5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-18">
          <SectionTitle>Services in the field of Education</SectionTitle>
          <p className="mt-4 text-[#666] leading-relaxed text-[17px]">
            He established Gokula Education Foundation, in 1962 through which he started the M.S.Ramaiah College of
            Engineering. Later, this was converted to M.S.Ramaiah Institute of Technology. During the last six decades,
            thousands of engineers have passed out of this institution and are serving with distinction not only in the
            Country but also abroad. In 1979, he started M.S.Ramaiah Medical College. As a part of the medical
            education, in 1985, he started 1,000 bed M.S.Ramaiah Medical Teaching Hospital. Today, this hospital is one
            of the best equipped hospitals in the city of Bangalore which is becoming a hi-tech city in medical
            facilities. Besides these institutions, M.S.Ramaiah Dental College, M.S.Ramaiah College of Pharmacy,
            M.S.Ramaiah College of Nursing, M.S.Ramaiah School of Nursing, M.S.Ramaiah College of Hotel Management,
            M.S.Ramaiah Institute of Management Studies and Research and M.S.Ramaiah College of Law have come up in the
            same campus. All these institutions are situated in a campus of about 100 acres. There is a Junior College,
            Degree College, High School and Nursery working under the Gokula Education Foundation.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-18">
        <div className="grid gap-10 md:gap-12">
          {sections.map(({ title, body }) => (
            <div key={title}>
              <SectionTitle>{title}</SectionTitle>
              <p className="mt-4 text-[#666] leading-relaxed text-[17px]">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
