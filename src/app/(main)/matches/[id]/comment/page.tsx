import { notFound } from "next/navigation";
import { getMatch } from "@/lib/data/matches";
import { getMyProfile } from "@/lib/data/auth";
import { getMatchTalk } from "@/lib/data/comments";
import { TalkView } from "@/components/match/talk-view";
import { PageHeader } from "@/components/ui/page-header";
import { isManagerRole } from "@/lib/roles";

export default async function MatchCommentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [match, profile] = await Promise.all([getMatch(id), getMyProfile()]);
  if (!match) notFound();

  const myMemberId = (profile?.member_id as string | null) ?? null;
  const role = (profile?.members as { role?: string } | null)?.role;
  const isManager = isManagerRole(role);
  const talk = await getMatchTalk(id, myMemberId);

  const score = match.score_for !== null ? ` · ${match.score_for} : ${match.score_against}` : "";

  return (
    <div className="space-y-4">
      <PageHeader back={`/matches/${id}`} title="경기 코멘트" description={`${match.type === "self" ? "자체전" : `vs ${match.opponent}`}${score}`} />

      <TalkView matchId={id} talk={talk} isManager={isManager} canComment={!!myMemberId} myMemberId={myMemberId} />
    </div>
  );
}
