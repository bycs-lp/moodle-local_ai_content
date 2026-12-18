<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace local_ai_content\route\api;

use core\tests\router\route_testcase;

/**
 * Tests for the scopes required by the routes of local_ai_content.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(importable_courses::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(importable_sources::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(index_states::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(source_overview::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(sources::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\scope\source\read::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\scope\source\write::class)]
final class scopes_test extends route_testcase {
    /** @var string[] Scope set of reading routes. */
    private const READ = ['local_ai_content:source:read'];

    /** @var string[] Scope set of writing routes. */
    private const WRITE = ['local_ai_content:source:read', 'local_ai_content:source:write'];

    /**
     * Data provider for test_route_scopes.
     *
     * @return array Datasets with the route class, the route method and the expected scope set.
     */
    public static function route_scopes_provider(): array {
        return [
            'index_sources' => ['classname' => index_states::class, 'methodname' => 'index_sources', 'expected' => self::WRITE],
            'get_index_states' => ['classname' => index_states::class, 'methodname' => 'get_index_states',
                'expected' => self::READ],
            'get_source_overview' => ['classname' => source_overview::class, 'methodname' => 'get_source_overview',
                'expected' => self::READ],
            'update_source_overview' => ['classname' => source_overview::class, 'methodname' => 'update_source_overview',
                'expected' => self::WRITE],
            'create_source' => ['classname' => sources::class, 'methodname' => 'create_source', 'expected' => self::WRITE],
            'get_source' => ['classname' => sources::class, 'methodname' => 'get_source', 'expected' => self::READ],
            'update_source' => ['classname' => sources::class, 'methodname' => 'update_source', 'expected' => self::WRITE],
            'delete_source' => ['classname' => sources::class, 'methodname' => 'delete_source', 'expected' => self::WRITE],
            'get_indexed_chunks' => ['classname' => sources::class, 'methodname' => 'get_indexed_chunks',
                'expected' => self::READ],
            'get_source_selection' => ['classname' => source_selection::class, 'methodname' => 'get_source_selection',
                'expected' => self::READ],
            'save_source_selection' => ['classname' => source_selection::class, 'methodname' => 'save_source_selection',
                'expected' => self::WRITE],
            'get_importable_courses' => ['classname' => importable_courses::class, 'methodname' => 'get_importable_courses',
                'expected' => self::READ],
            'get_importable_sources' => ['classname' => importable_sources::class, 'methodname' => 'get_importable_sources',
                'expected' => self::READ],
        ];
    }

    /**
     * Reading routes require the read scope, writing routes the read and the write scope.
     *
     * @param string $classname The route class.
     * @param string $methodname The route method.
     * @param string[] $expected The identifiers of the required scopes.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('route_scopes_provider')]
    public function test_route_scopes(string $classname, string $methodname, array $expected): void {
        $this->assert_route_required_scopes([$expected], [$classname, $methodname]);
    }
}
