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

namespace local_ai_content\local;

/**
 * Service deriving the indexing states of sources for the current user.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class index_status_service {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var embedding_model_resolver Resolver of the embedding model of the current user. */
        private readonly embedding_model_resolver $modelresolver,
    ) {
    }

    /**
     * Return the indexing state of one source.
     *
     * @param source $source The source.
     * @return index_state The state.
     */
    public function get_state(source $source): index_state {
        return $this->get_states([$source])[$source->get_id()];
    }

    /**
     * Return the indexing states of the given sources.
     *
     * @param source[] $sources The sources.
     * @return index_state[] The states indexed by source id.
     */
    public function get_states(array $sources): array {
        $sourceids = array_map(static fn(source $source): int => $source->get_id(), $sources);
        $indexes = model_index::get_for_sources($sourceids);
        $currentmodel = $this->modelresolver->get_current_model();

        $states = [];
        foreach ($sources as $source) {
            $states[$source->get_id()] = index_state::from_source($source, $indexes[$source->get_id()] ?? [], $currentmodel);
        }
        return $states;
    }

    /**
     * Return one page of the indexing states of the enabled indexable sources in the given contexts.
     *
     * Disabled sources cannot be indexed, so their state is not polled.
     *
     * @param int[] $contextids Moodle context ids.
     * @param sort_order $sort The sort order, by "sourceid".
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of states per page.
     * @return array{items: array[], total: int} API representations of the states of the page and the number of all states.
     */
    public function get_states_for_contexts(array $contextids, sort_order $sort, int $page, int $pagesize): array {
        $sources = array_filter(
            source::get_records_by_contextids($contextids),
            static fn(source $source): bool => $source->get_enabled()
                && in_array($source->get_sourcetype(), [source::TYPE_MODULE, source::TYPE_DOCUMENT], true)
        );
        usort($sources, static fn(source $a, source $b): int => $sort->compare($a->get_id(), $b->get_id()));
        $pagesources = array_slice($sources, ($page - 1) * $pagesize, $pagesize);

        return [
            'items' => array_values(array_map(
                static fn(index_state $state): array => $state->to_array(),
                $this->get_states($pagesources)
            )),
            'total' => count($sources),
        ];
    }
}
