<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Enums\ProposalStatus;
use App\Models\ContentProposal;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\User;
use App\Services\Content\ContentPublisher;
use App\Services\Content\ProposalService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use InvalidArgumentException;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class ContentProposalTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private ProposalService $proposals;

    private User $native;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        $this->proposals = app(ProposalService::class);
        $this->native = User::factory()->panelRole(PanelRole::Native)->create();
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
    }

    private function item(string $publicId = '101abc'): Item
    {
        return Item::where('public_id', $publicId)->sole();
    }

    private function lesson(): Lesson
    {
        return Lesson::where('number', 1)->sole();
    }

    public function test_an_approved_word_correction_becomes_a_draft_not_a_live_change(): void
    {
        $proposal = $this->proposals->proposeEdit($this->item(), ['meaning' => 'درود', 'arabic' => 'مرحبا'], 'رایج‌تر است', $this->native);

        $this->assertSame(['meaning' => 'سلام'], $proposal->original);
        $this->assertSame(['meaning' => 'درود'], $proposal->proposed);

        $this->proposals->approve($proposal, $this->admin, 'ممنون');

        $this->assertSame(ProposalStatus::Approved, $proposal->status);
        $this->assertSame($this->admin->id, $proposal->reviewer_id);
        $this->assertSame('سلام', $this->item()->meaning);
        $this->assertSame(['meaning' => 'درود'], $this->item()->draft->payload);
    }

    public function test_approval_keeps_an_admins_own_pending_draft(): void
    {
        app(ContentPublisher::class)->save($this->item(), ['plural' => 'مراحبات'], $this->admin);
        $proposal = $this->proposals->proposeEdit($this->item(), ['meaning' => 'درود'], null, $this->native);

        $this->proposals->approve($proposal, $this->admin);

        $this->assertEqualsCanonicalizing(['plural' => 'مراحبات', 'meaning' => 'درود'], $this->item()->draft->payload);
    }

    public function test_a_proposal_that_changes_nothing_or_touches_keys_is_refused(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->proposals->proposeEdit($this->item(), ['meaning' => 'سلام', 'public_id' => 'x', 'rank' => 9], null, $this->native);
    }

    public function test_grammar_sections_cannot_be_proposed_but_dialogues_can(): void
    {
        $sections = $this->lesson()->sections->keyBy('type');
        $this->assertSame([], $this->proposals->editableFields($sections['grammar']));

        $body = ['lines' => [['ar' => 'مرحبا!', 'fa' => 'سلام!']]];
        $proposal = $this->proposals->proposeEdit($sections['dialogue'], ['body' => $body], null, $this->native);
        $this->proposals->approve($proposal, $this->admin);

        $this->assertSame($body, LessonSection::find($sections['dialogue']->id)->draft->payload['body']);
    }

    public function test_an_approved_word_order_applies_at_once_and_adapts_to_later_changes(): void
    {
        $lesson = $this->lesson();
        $order = $this->proposals->wordOrder($lesson);
        $proposal = $this->proposals->proposeOrder($lesson, array_reverse($order), null, $this->native);

        $added = app(ContentPublisher::class)->create(Item::class, ['lesson_id' => $lesson->id, 'kind' => 'word', 'arabic' => 'بيت', 'meaning' => 'خانه'], $this->admin);
        $this->assertTrue($this->proposals->isOutdated($proposal));

        $this->proposals->approve($proposal, $this->admin);

        $this->assertSame([...array_reverse($order), $added->id], $this->proposals->wordOrder($lesson));
    }

    public function test_an_order_with_foreign_words_is_refused(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->proposals->proposeOrder($this->lesson(), [$this->item('102xyz')->id], null, $this->native);
    }

    public function test_a_proposal_is_reviewed_only_once(): void
    {
        $proposal = $this->proposals->proposeEdit($this->item(), ['meaning' => 'درود'], null, $this->native);
        $this->proposals->reject($proposal, $this->admin, 'معنی فعلی درست است');

        $this->assertSame(ProposalStatus::Rejected, $proposal->status);
        $this->assertNull($this->item()->draft);

        $this->expectException(InvalidArgumentException::class);
        $this->proposals->approve($proposal, $this->admin);
    }

    public function test_natives_propose_and_see_only_their_own_admins_review(): void
    {
        $proposal = $this->proposals->proposeEdit($this->item(), ['meaning' => 'درود'], null, $this->native);
        $otherNative = User::factory()->panelRole(PanelRole::Native)->create();

        $this->assertTrue($this->native->can('create', ContentProposal::class));
        $this->assertFalse($this->admin->can('create', ContentProposal::class));
        $this->assertTrue($this->native->can('view', $proposal));
        $this->assertFalse($otherNative->can('view', $proposal));
        $this->assertFalse($this->native->can('review', $proposal));
        $this->assertTrue($this->admin->can('review', $proposal));
    }
}
