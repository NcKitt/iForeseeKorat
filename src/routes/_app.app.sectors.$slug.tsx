import { createFileRoute } from "@tanstack/react-router";
import { SectorTemplate } from "@/components/foresee/SectorTemplate";

export const Route = createFileRoute("/_app/app/sectors/$slug")({
  head: ({ params }) => {
    const title = `ด้าน ${params.slug} — iForesee KORAT`;
    const description =
      "เรื่องจริงที่เผยแพร่และผ่านการตรวจทานของด้านนี้ พร้อมหลักฐาน แหล่งข้อมูล และวิธีวิเคราะห์ของจังหวัดนครราชสีมา";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: SectorPage,
});

function SectorPage() {
  const { slug } = Route.useParams();
  return <SectorTemplate slug={slug} />;
}
