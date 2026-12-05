<?php

namespace Tests\Unit;

use App\Support\GrammarHtml;
use PHPUnit\Framework\TestCase;

class GrammarHtmlTest extends TestCase
{
    public function test_course_markup_is_kept_as_is(): void
    {
        $html = '<p class="nt">نکته</p><table class="tb "><thead><tr><th>فارسی</th></tr></thead>'
            .'<tbody><tr><td><span class="a">كيفَك؟</span></td></tr></tbody></table>';

        $this->assertSame($html, GrammarHtml::clean($html));
    }

    public function test_scripts_handlers_and_unknown_tags_are_removed(): void
    {
        $html = '<p onclick="x()" style="color:red" class="nt">a<script>alert(1)</script>'
            .'<a href="javascript:x()">b</a><!-- c --></p><iframe src="//evil"></iframe>';

        $this->assertSame('<p class="nt">ab</p>', GrammarHtml::clean($html));
    }

    public function test_empty_input_stays_empty(): void
    {
        $this->assertSame('', GrammarHtml::clean('   '));
    }
}
