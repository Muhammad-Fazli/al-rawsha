<?php

namespace Tests\Feature\Admin;

use App\Enums\ContentStatus;
use App\Enums\PanelRole;
use App\Enums\ProposalKind;
use App\Enums\ProposalStatus;
use App\Filament\Pages\StudyLessons;
use App\Filament\Resources\ContentProposals\ContentProposalResource;
use App\Filament\Resources\ContentProposals\Pages\ListContentProposals;
use App\Filament\Resources\ContentProposals\Pages\ViewContentProposal;
use App\Filament\Resources\Lessons\Pages\ListLessons;
use App\Models\ContentProposal;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\User;
use App\Services\Content\ProposalService;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Features\SupportTesting\Testable;
use Livewire\Livewire;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class NativeReviewTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private const PROPOSED = 'پیشنهاد ثبت شد و پس از بررسی مدیر اعمال می‌شود.';

    private User $native;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        Filament::setCurrentPanel('admin');
        $this->native = User::factory()->panelRole(PanelRole::Native)->create();
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
    }

    private function lesson(): Lesson
    {
        return Lesson::where('number', 1)->sole();
    }

    private function word(): Item
    {
        return Item::where('public_id', '101abc')->sole();
    }

    private function section(string $type): LessonSection
    {
        return $this->lesson()->sections->firstWhere('type', $type);
    }

    private function study(User $user): Testable
    {
        $this->actingAs($user);

        return Livewire::withQueryParams(['lesson' => $this->lesson()->id])->test(StudyLessons::class);
    }

    /** The values the word form starts from, with the meaning changed. */
    private function wordForm(string $meaning): array
    {
        $values = app(ProposalService::class)->currentValues($this->word());
        // A simple repeater's state is keyed by its field name until the form flattens it.
        $values['examples'] = array_map(fn (string $example) => ['example' => $example], $values['examples']);

        return [...$values, 'meaning' => $meaning, 'note' => 'رایج‌تر است'];
    }

    private function propose(Item $item, string $meaning): ContentProposal
    {
        return app(ProposalService::class)->proposeEdit($item, ['meaning' => $meaning], null, $this->native);
    }

    public function test_native_reads_the_study_index_and_a_lesson(): void
    {
        $this->actingAs($this->native);

        Livewire::test(StudyLessons::class)->assertSee('سلام')->assertSee('ضمیرها');

        $this->study($this->native)
            ->assertSee('درس اول')
            ->assertSee('مرحبا')
            ->assertSee('حالت چطوره')
            ->assertSee('مراحب')
            ->assertSee('<p>نکته</p>', escape: false)
            ->assertSeeHtml('lang="ar"')
            ->assertActionVisible(['name' => 'proposeWord', 'arguments' => ['item' => $this->word()->id]])
            ->assertActionVisible(['name' => 'proposeDialogue', 'arguments' => ['section' => $this->section('dialogue')->id]])
            ->assertActionVisible(['name' => 'proposePassage', 'arguments' => ['section' => $this->section('passage')->id]])
            ->assertActionVisible(['name' => 'proposeOrder', 'arguments' => ['lesson' => $this->lesson()->id]]);
    }

    public function test_the_lessons_table_links_to_the_study_page(): void
    {
        $this->actingAs($this->native);

        Livewire::test(ListLessons::class)->assertTableActionHasUrl('study', StudyLessons::getUrl(['lesson' => $this->lesson()->id]), $this->lesson());
    }

    public function test_hidden_words_are_left_out_and_drafts_are_marked(): void
    {
        $this->word()->forceFill(['status' => ContentStatus::Hidden])->save();
        Item::where('public_id', '101abcx')->sole()->forceFill(['status' => ContentStatus::Draft])->save();

        $this->study($this->native)->assertDontSee('مراحب')->assertSee('پیش‌نویس');
    }

    public function test_admin_reads_a_lesson_without_propose_actions(): void
    {
        $this->study($this->admin)
            ->assertSee('مرحبا')
            ->assertActionHidden(['name' => 'proposeWord', 'arguments' => ['item' => $this->word()->id]])
            ->assertActionHidden(['name' => 'proposeOrder', 'arguments' => ['lesson' => $this->lesson()->id]]);
    }

    public function test_native_proposes_a_word_correction_without_changing_the_word(): void
    {
        $this->study($this->native)
            ->callAction('proposeWord', $this->wordForm('درود'), ['item' => $this->word()->id])
            ->assertHasNoActionErrors()
            ->assertNotified(self::PROPOSED);

        $proposal = ContentProposal::sole();
        $this->assertSame(ProposalStatus::Pending, $proposal->status);
        $this->assertSame($this->native->id, $proposal->user_id);
        $this->assertSame(['meaning' => 'درود'], $proposal->proposed);
        $this->assertSame('رایج‌تر است', $proposal->note);
        $this->assertSame('سلام', $this->word()->meaning);
    }

    public function test_an_unchanged_word_form_creates_nothing_and_shows_an_error(): void
    {
        $this->study($this->native)
            ->callAction('proposeWord', $this->wordForm('سلام'), ['item' => $this->word()->id])
            ->assertNotified('تغییری انجام نشده است؛ مقدار را اصلاح کنید.');

        $this->assertSame(0, ContentProposal::count());
    }

    public function test_native_proposes_dialogue_and_passage_text_in_the_stored_shape(): void
    {
        $lines = [['ar' => 'أهلا', 'fa' => 'خوش آمدی']];

        $this->study($this->native)
            ->callAction('proposeDialogue', ['body' => ['lines' => $lines]], ['section' => $this->section('dialogue')->id])
            ->callAction('proposePassage', ['body' => ['ar' => 'نص جديد', 'fa' => 'متن تازه']], ['section' => $this->section('passage')->id]);

        $this->assertSame(['lines' => $lines], ContentProposal::where('kind', ProposalKind::Edit)->firstWhere('proposable_id', $this->section('dialogue')->id)->proposed['body']);
        $this->assertSame(['ar' => 'نص جديد', 'fa' => 'متن تازه'], ContentProposal::firstWhere('proposable_id', $this->section('passage')->id)->proposed['body']);
    }

    public function test_native_proposes_a_word_order(): void
    {
        $order = app(ProposalService::class)->wordOrder($this->lesson());
        $reversed = array_map(fn (int $id) => ['id' => $id], array_reverse($order));

        $this->study($this->native)
            ->callAction('proposeOrder', ['items' => $reversed, 'note' => null], ['lesson' => $this->lesson()->id])
            ->assertNotified(self::PROPOSED);

        $proposal = ContentProposal::sole();
        $this->assertSame(ProposalKind::Reorder, $proposal->kind);
        $this->assertSame(['items' => array_reverse($order)], $proposal->proposed);
        $this->assertSame($order, app(ProposalService::class)->wordOrder($this->lesson()));
    }

    public function test_natives_list_only_their_own_proposals_and_admins_list_all(): void
    {
        $other = User::factory()->panelRole(PanelRole::Native)->create();
        $mine = $this->propose($this->word(), 'درود');
        $theirs = app(ProposalService::class)->proposeEdit($this->word(), ['meaning' => 'سلام!'], null, $other);

        $this->actingAs($this->native);
        Livewire::test(ListContentProposals::class)->assertCanSeeTableRecords([$mine])->assertCanNotSeeTableRecords([$theirs]);

        $this->actingAs($this->admin);
        Livewire::test(ListContentProposals::class)->assertCanSeeTableRecords([$mine, $theirs]);
    }

    public function test_a_native_cannot_open_someone_elses_proposal(): void
    {
        $other = User::factory()->panelRole(PanelRole::Native)->create();
        $theirs = app(ProposalService::class)->proposeEdit($this->word(), ['meaning' => 'درود'], null, $other);

        $this->actingAs($this->native)
            ->get(ContentProposalResource::getUrl('view', ['record' => $theirs]))
            ->assertForbidden();
    }

    public function test_the_navigation_badge_counts_pending_proposals_for_admins_only(): void
    {
        $this->propose($this->word(), 'درود');

        $this->actingAs($this->admin);
        $this->assertSame('1', ContentProposalResource::getNavigationBadge());

        $this->actingAs($this->native);
        $this->assertNull(ContentProposalResource::getNavigationBadge());
    }

    public function test_admin_sees_the_comparison_and_approves_a_word_proposal(): void
    {
        $proposal = $this->propose($this->word(), 'درود');

        $this->actingAs($this->admin);
        Livewire::test(ViewContentProposal::class, ['record' => $proposal->getRouteKey()])
            ->assertSee('مقدار قبلی (هنگام پیشنهاد)')
            ->assertSee('درود')
            ->assertDontSee('این مورد پس از ثبت پیشنهاد تغییر کرده است')
            ->callAction('approve', ['review_note' => 'ممنون'])
            ->assertNotified('پیشنهاد تأیید شد.')
            ->assertActionHidden('approve');

        $this->assertSame(ProposalStatus::Approved, $proposal->refresh()->status);
        $this->assertSame('سلام', $this->word()->meaning);
        $this->assertSame(['meaning' => 'درود'], $this->word()->draft->payload);
    }

    public function test_admin_rejects_with_a_note_and_is_warned_about_outdated_proposals(): void
    {
        $proposal = $this->propose($this->word(), 'درود');
        $this->word()->update(['meaning' => 'سلام!']);

        $this->actingAs($this->admin);
        Livewire::test(ViewContentProposal::class, ['record' => $proposal->getRouteKey()])
            ->assertSee('این مورد پس از ثبت پیشنهاد تغییر کرده است؛ قبل از تأیید مقایسه کنید.')
            ->callAction('reject', ['review_note' => null])
            ->assertHasActionErrors(['review_note' => 'required'])
            ->setActionData(['review_note' => 'معنی فعلی درست است'])
            ->callMountedAction()
            ->assertNotified('پیشنهاد رد شد.');

        $proposal->refresh();
        $this->assertSame(ProposalStatus::Rejected, $proposal->status);
        $this->assertSame('معنی فعلی درست است', $proposal->review_note);
        $this->assertNull($this->word()->draft);
    }

    public function test_a_reviewed_proposal_cannot_be_reviewed_again(): void
    {
        $proposal = $this->propose($this->word(), 'درود');
        app(ProposalService::class)->reject($proposal, $this->admin);

        $this->actingAs($this->admin);
        Livewire::test(ViewContentProposal::class, ['record' => $proposal->getRouteKey()])
            ->assertActionHidden('approve')
            ->assertActionHidden('reject');
    }

    public function test_a_native_sees_their_proposal_without_review_actions(): void
    {
        $proposal = $this->propose($this->word(), 'درود');

        $this->actingAs($this->native);
        Livewire::test(ViewContentProposal::class, ['record' => $proposal->getRouteKey()])
            ->assertSee('درود')
            ->assertActionHidden('approve')
            ->assertActionHidden('reject');
    }

    public function test_the_comparison_lists_a_word_order_proposal_as_words(): void
    {
        $lesson = $this->lesson();
        $order = app(ProposalService::class)->wordOrder($lesson);
        $proposal = app(ProposalService::class)->proposeOrder($lesson, array_reverse($order), null, $this->native);

        $this->actingAs($this->admin);
        Livewire::test(ViewContentProposal::class, ['record' => $proposal->getRouteKey()])
            ->assertSeeInOrder(['مرحبا', 'كيفك', 'كيفك', 'مرحبا'])
            ->assertDontSee('"items"', escape: false);
    }
}
