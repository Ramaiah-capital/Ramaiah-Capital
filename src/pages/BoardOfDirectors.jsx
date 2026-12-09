import { useMemo, useState } from 'react';
import { PageHero } from '../components/ui';
import useSeo from '../hooks/useSeo';

const directors = [
  {
    name: 'Mr. Kodandaram Ramaiah',
    role: 'Promoter & Managing Director',
    imageBase: 'KODANDARAM',
    paragraphs: [
      'Mr. Kodandaram Ramaiah is the promoter and Managing Director of Ramaiah Capital Private Limited. He holds a Bachelor’s degree in Horticulture from the University of Agriculture Sciences Bangalore and a Master’s Degree in Plant Sciences from the University of Idaho, USA. He is son of Late Dr. M.S.Ramaiah the well known educationist and visionary entrepreneur of Karnataka who set up the Ramaiah Group of Educational Institutions. He has experience of working in a corporate at New York and on return to India he has turned in to a successful entrepreneur by setting up Businesses in the Agro chemicals, Hospitality, International trade, Coffee cultivation and Agri Bio technology.',
      'He has varied experience in administration and is a born entrepreneur, running numerous business entities such as M S Ramaiah International Pvt Ltd, MSR Chemicals & Fertilizers Pvt. Ltd etc. MSR Bio tech Pvt Ltd, MSR Hotels Pvt Ltd. He is also the Director of M/s. Ramaiah Educational Institutions and advisor to Gokula Education Foundation which run the famous M.S.Ramaiah Group of Education Institutions with M.S.Ramaiah University and more than 18 colleges and15000 students under its fold.',
    ],
  },
  {
    name: 'Dr. Meena Kodandaram',
    role: 'Director',
    imageBase: '01meena',
    paragraphs: [
      'Dr. Meena Kodandaram W/o Mr. Kodandaram Ramaiah holds a MBBS Degree and has completed Diploma in Geriatrics from Rajiv Gandhi University of Health Sciences. She is actively involved in the management of various companies with which she is associated as a promoter and Director. She is also responsible for the strategy and execution of the businesses - setting direction and enabling rapid client adoption. She has overall strategic and operational responsibility for the entire portfolio of the Company’s offerings.',
      'She is the Director of MSR Chemicals & Fertilizers Pvt. Ltd. established in the year 2001 for manufacturing and marketing quality granulated fertilizers. MSR Biotech Pvt. Ltd which produces tissue culture plants that are disease-free, and high yielding and also considerably reduces the cost of production. The company has state-of-the-art R&D lab for developing new tissue cultured plants. She is also director of MSR Hotel (Bangalore) Pvt. Ltd, and Adwise Communications Pvt. Ltd to service clients in the areas of designing and production of advertising (both electronic & print media) for various corporates.',
    ],
  },
  {
    name: 'Mr. Kalyanaraman',
    role: 'Director',
    imageBase: 'Kalyanaraman',
    paragraphs: [
      'Mr Kalyanaraman is a Science Graduate in Chemistry and professionally qualified with C.A.I.I.B. He started his career in Banking in 1972 with Bank of India and rose to the position of General Manager. The critical assignments included positions such as Chief Manager, Large Borrower\'s Department at Hyderabad, Chief Regional Manager at Vadodara, Jt. Zonal Manager at Pune, Head of Policy Section at Head Office BOI, Zonal Manager at Karnataka, Field General Manager at Chennai and General Manager of Priority Sector Credit at Head Office. Highly successful commercial banker, having an impeccable career record spanning 38 years. In Bank of India, rose to the level of General Manager (just below the Board level) and later on joined Federal Bank, the largest private sector bank in Southern India as an Executive Director – a Board position.',
      'The final job assignment was in Centrum Capital Ltd., as head of Debt Syndication where he was Managing Director from November 2012 to July 2015. His Area of focus continued to be Business Development including for Debt Syndication, Private Equity Funds, Strategic Investments, etc. besides Restructuring of Stressed Accounts. He retired from Centrum Capital Ltd in 2018. Special attainments includes Guiding Federal Bank through its transformation process, Contributed to Federal Bank’s growth story during tenure. Providing inspirational leadership to a large workforce, especially during critical transition period in the organization and mentoring change agents. Been a guest faculty member on policy issues in the areas of loans at Bank’s Staff Training College/Indian Institute Of Banking and Finance etc.',
    ],
  },
  {
    name: 'Mr. R.S. Mani',
    role: 'Director',
    imageBase: 'Mani',
    paragraphs: [
      'Mr R.S.Mani has completed his Bachelor’s Degree in Science and PG Diploma in Journalism and Public Relations. He has a rich, vast and varied experience of over 4 decades in Core Banking, Finance, Hospitality and freelance Journalism. He began his distinguished career with Andhra Bank and had worked in various areas of banking before taking voluntary retirement. After resigning from Andhra Bank after 30 years of service, Mr. R.S.Mani was a freelance columnist for The New Indian Express, Chennai for a period of 3-4 years writing on various aspects of banking, Credit and Debit Cards etc., besides participating in seminars on personal banking during that period. From 2005 on-wards, he has been associated with the Kodandaram Ramaiah Group as the Group CEO looking after the group companies. Mr Mani has been associated with well known law firms and is also on the board of some companies.',
    ],
  },
  {
    name: 'Mr. Y N Rao',
    role: 'Independent Director',
    imageBase: 'Y N Rao',
    paragraphs: [
      'Banking and financial services professional with 36 years of public-sector banking experience (1985–2021), spanning managerial, executive, and board-level roles. Served as Executive Director at Vijaya Bank, Syndicate Bank, and Bank of Maharashtra, with experience in information technology, credit, treasury, and foreign-exchange management. Subsequently served as RBI-nominated Administrator of Reliance Capital Limited, leading its resolution under the Insolvency & Bankruptcy Code, 2016, and concluding the process with handover to IndusInd International Holdings Limited (Hinduja Group).',
      'Current assignments include independent directorships at Capital Small Finance Bank Limited, Canara Bank Securities Limited, Maximus ARC, Ramaiah Capital Private Limited, i25 Outreach Private Limited, and iMFAST, alongside a trustee role at Canara Robeco Mutual Fund. Earlier experience includes branch and regional leadership, compliance, and banking technology assignments.',
    ],
  },
  {
    name: 'MR. Akash S Ramaiah',
    role: 'Director',
    imageBase: ['Akash S Ramaiah', 'Akash S'],
    paragraphs: [
      'Akash S. Ramaiah brings experience across venture capital, investment banking, and early-stage company building. He spent six years in investment banking at Solomon Partners and Progress Partners. There he advised on over $15 billion in M&A and capital raise transactions across technology, media, and digital infrastructure. He then moved into early-stage investing, sourcing and evaluating pre-seed and seed investments in B2B SaaS and AI companies. His work has also included hands-on support for portfolio startups on go-to-market strategy, pricing, financial modeling, and fundraising. He has mentored founders through Ramaiah Evolute in Bangalore and NYU Tandon Future Labs in New York. With roots in both India and the US, Akash focuses on AI and healthcare. He holds a BSBA in Finance and Entrepreneurship from Northeastern University and has passed CFA Level I.',
    ],
  },
];

const imageCandidates = (base) => {
  const bases = Array.isArray(base) ? base : [base];
  const names = new Set();
  for (const value of bases) {
    [
      value,
      value.toLowerCase(),
      value.toUpperCase(),
      value.replace(/\s+/g, '_'),
      value.replace(/\s+/g, '-'),
      value.replace(/\s+/g, ''),
    ].forEach((name) => names.add(name));
  }
  const extensions = ['jpg', 'jpeg', 'png', 'webp'];
  return ['/directors', '/images'].flatMap((folder) =>
    [...names].flatMap((name) => extensions.map((ext) => `${folder}/${name}.${ext}`))
  );
};

const initialsOf = (name) => {
  const parts = name.replace(/^(mr\.|dr\.)\s*/i, '').split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return parts.slice(0, 2).map((word) => word[0]).join('').toUpperCase();
};

function DirectorPhoto({ director }) {
  const candidates = useMemo(() => imageCandidates(director.imageBase), [director.imageBase]);
  const [index, setIndex] = useState(0);

  if (index >= candidates.length) {
    return (
      <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl border border-[#e5e5e5] bg-[#f7f7f7] text-4xl font-bold text-[#e63847] shadow-sm">
        {initialsOf(director.name)}
      </div>
    );
  }

  return (
    <img
      src={candidates[index]}
      alt={director.name}
      onError={() => setIndex((current) => current + 1)}
      className="w-full rounded-2xl object-cover shadow-lg"
    />
  );
}

export default function BoardOfDirectors() {
  useSeo(
    'Board of Directors | Ramaiah Capital',
    'Meet the Board of Directors of Ramaiah Capital Private Limited.'
  );

  return (
    <>
      <PageHero
        title="Board of Directors"
        subtitle="The experienced leaders guiding Ramaiah Capital with their knowledge, vision and commitment."
        crumbs={[
          { label: 'About Us', to: '/about' },
          { label: 'Board of Directors' },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-18">
        <div className="space-y-14 md:space-y-20">
          {directors.map((director, index) => (
            <article
              key={director.name}
              className={`grid items-start gap-8 lg:grid-cols-[minmax(0,320px)_1fr] lg:gap-12 ${
                index > 0 ? 'border-t border-[#eee] pt-14 md:pt-20' : ''
              }`}
            >
              <div className="relative mx-auto w-full max-w-[320px] lg:mx-0">
                <div className="absolute -top-3 -left-3 h-16 w-16 border-l-4 border-t-4 border-[#e63847] rounded-tl-xl hidden md:block" />
                <DirectorPhoto director={director} />
                <div className="absolute -bottom-3 -right-3 h-16 w-16 border-r-4 border-b-4 border-[#e63847] rounded-br-xl hidden md:block" />
                <div className="mt-5 rounded-xl border border-[#e5e5e5] bg-white p-4 text-center shadow-sm">
                  <p className="font-bold text-[#171717]">{director.name}</p>
                  <p className="mt-0.5 text-sm font-medium text-[#e63847]">{director.role}</p>
                </div>
              </div>

              <div>
                <h2 className="flex items-center gap-3 text-2xl font-bold text-[#171717]">
                  <span className="h-8 w-1.5 shrink-0 rounded-full bg-[#e63847]" />
                  {director.name}
                </h2>
                <p className="mt-2 text-sm font-semibold uppercase tracking-wider text-[#e63847]">
                  {director.role}
                </p>
                {director.paragraphs.map((paragraph, paragraphIndex) => (
                  <p
                    key={paragraphIndex}
                    className="mt-4 text-[17px] leading-relaxed text-[#666]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
