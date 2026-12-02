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
 * Wrapper class for local_ai_content_sources records.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source {
    /** @var string Source type for Moodle activities. */
    public const TYPE_MODULE = 'module';

    /** @var string Source type for manually entered documents. */
    public const TYPE_DOCUMENT = 'document';

    /** @var string Source type for external content already present in a vector store. */
    public const TYPE_EXTERNAL = 'external';

    /** @var ?\stdClass Raw DB record. */
    protected ?\stdClass $record = null;

    /** @var int Record id. */
    protected int $id = 0;

    /** @var int Context id this source belongs to. */
    protected int $contextid = 0;

    /** @var string Source type identifier. */
    protected string $sourcetype = self::TYPE_MODULE;

    /** @var ?int Related course module id for module sources. */
    protected ?int $cmid = null;

    /** @var ?string Optional source display name. */
    protected ?string $name = null;

    /** @var ?string Optional source description. */
    protected ?string $description = null;

    /** @var ?string Optional plain-text content for document sources. */
    protected ?string $content = null;

    /** @var ?string Optional JSON filter identifying the vectors of an external source. */
    protected ?string $externalfilter = null;

    /** @var ?string Backend name of the collection holding the vectors of an external source. */
    protected ?string $externalcollection = null;

    /** @var ?string Name of the embedding model which created the vectors of an external source. */
    protected ?string $externalmodel = null;

    /** @var ?source_citation Optional source-level citation metadata. */
    protected ?source_citation $citation = null;

    /** @var ?int Vector store instance id (local_ai_manager_vecstore.id) holding this source's vectors. */
    protected ?int $vecstoreid = null;

    /** @var bool Whether this source is shared with AI (content readable by AI features, indexable, selectable). */
    protected bool $enabled = true;

    /** @var ?int Number of characters of the last extracted content of a module source, null if never extracted. */
    protected ?int $contentlength = null;

    /** @var int User id that last modified this record. */
    protected int $usermodified = 0;

    /** @var int Created timestamp. */
    protected int $timecreated = 0;

    /** @var int Modified timestamp. */
    protected int $timemodified = 0;

    /** @var ?string View URL of the course module of a module source, empty if it has none, null if not resolved yet. */
    protected ?string $moduleurl = null;

    /**
     * Constructor.
     *
     * @param int $id Existing record id, or 0 for a new object.
     */
    public function __construct(int $id = 0) {
        $this->id = $id;
        $this->load();
    }

    /**
     * Load this object from DB when id exists.
     */
    public function load(): void {
        global $DB;

        $record = $DB->get_record('local_ai_content_sources', ['id' => $this->id]);
        if (!$record) {
            return;
        }
        $this->map_record($record);
    }

    /**
     * Persist the object to DB.
     */
    public function store(): void {
        global $DB, $USER;

        $clock = \core\di::get(\core\clock::class);
        $record = new \stdClass();
        $record->contextid = $this->contextid;
        $record->sourcetype = $this->sourcetype;
        $record->cmid = $this->cmid;
        $record->name = $this->name;
        $record->description = $this->description;
        $record->content = $this->content;
        $record->externalfilter = $this->externalfilter;
        $record->externalcollection = $this->externalcollection;
        $record->externalmodel = $this->externalmodel;
        $record->citation = $this->citation !== null ? $this->citation->to_json() : null;
        $record->vecstoreid = $this->vecstoreid;
        $record->enabled = $this->enabled ? 1 : 0;
        $record->contentlength = $this->contentlength;
        $record->usermodified = $this->usermodified ?: (int)$USER->id;
        $record->timemodified = $clock->time();

        if ($this->record === null) {
            // A restored source keeps its original creation time.
            $record->timecreated = $this->timecreated ?: $record->timemodified;
            $record->id = $DB->insert_record('local_ai_content_sources', $record);
            $this->id = (int)$record->id;
        } else {
            $record->id = $this->id;
            $record->timecreated = $this->timecreated;
            $DB->update_record('local_ai_content_sources', $record);
        }

        $this->map_record($record);
    }

    /**
     * Retrieve one source instance by arbitrary conditions.
     *
     * @param array $conditions DML conditions.
     * @return ?self Null when not found.
     */
    public static function get_record(array $conditions): ?self {
        global $DB;

        $record = $DB->get_record('local_ai_content_sources', $conditions);
        if (!$record) {
            return null;
        }
        return self::from_record($record);
    }

    /**
     * Retrieve source instances by cmid list.
     *
     * @param int[] $cmids Course module ids.
     * @return self[] The module sources of the course modules, indexed by record id.
     */
    public static function get_records_by_cmids(array $cmids): array {
        global $DB;

        $cmids = array_values(array_unique(array_filter(array_map('intval', $cmids))));
        if (empty($cmids)) {
            return [];
        }
        $records = $DB->get_records_list('local_ai_content_sources', 'cmid', $cmids);
        $instances = [];
        foreach ($records as $record) {
            $instances[(int) $record->id] = self::from_record($record);
        }
        return $instances;
    }

    /**
     * Retrieve source instances attached to any of the given context ids.
     *
     * @param int[] $contextids Moodle context ids.
     * @return self[] The sources of the contexts, indexed by record id.
     */
    public static function get_records_by_contextids(array $contextids): array {
        global $DB;

        $contextids = array_values(array_unique(array_filter(array_map('intval', $contextids))));
        if (empty($contextids)) {
            return [];
        }
        $records = $DB->get_records_list('local_ai_content_sources', 'contextid', $contextids);
        $instances = [];
        foreach ($records as $record) {
            $instances[(int) $record->id] = self::from_record($record);
        }
        return $instances;
    }

    /**
     * Retrieve source instances by their record ids.
     *
     * @param int[] $ids local_ai_content_sources record ids.
     * @return self[] Indexed by record id.
     */
    public static function get_records_by_ids(array $ids): array {
        global $DB;

        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
        if (empty($ids)) {
            return [];
        }
        $records = $DB->get_records_list('local_ai_content_sources', 'id', $ids);
        $instances = [];
        foreach ($records as $record) {
            $instances[(int) $record->id] = self::from_record($record);
        }
        return $instances;
    }

    /**
     * Resolve the courses of the course modules of module sources with one query.
     *
     * @param self[] $sources Sources of any type, only module sources are resolved.
     * @return array<int, int> The course ids indexed by course module id, course modules which do not exist are omitted.
     */
    public static function get_module_courseids(array $sources): array {
        global $DB;

        $cmids = [];
        foreach ($sources as $source) {
            if ($source->get_sourcetype() === self::TYPE_MODULE) {
                $cmids[] = $source->get_cmid();
            }
        }
        if (empty($cmids)) {
            return [];
        }
        [$insql, $params] = $DB->get_in_or_equal(array_unique($cmids), SQL_PARAMS_NAMED, 'cm');
        return array_map('intval', $DB->get_records_select_menu('course_modules', "id {$insql}", $params, '', 'id, course'));
    }

    /**
     * Build wrapper object from DB record.
     *
     * @param \stdClass $record Database record.
     * @return self The source of the record.
     */
    public static function from_record(\stdClass $record): self {
        $source = new self();
        $source->map_record($record);
        return $source;
    }

    /**
     * Map DB data into object properties.
     *
     * @param \stdClass $record Database record.
     */
    protected function map_record(\stdClass $record): void {
        $this->record = $record;
        $this->id = (int)$record->id;
        $this->contextid = (int)$record->contextid;
        $this->sourcetype = (string)$record->sourcetype;
        $this->cmid = $record->cmid === null ? null : (int)$record->cmid;
        $this->name = $record->name;
        $this->description = $record->description;
        $this->content = $record->content;
        $this->externalfilter = $record->externalfilter;
        $this->externalcollection = $record->externalcollection;
        $this->externalmodel = $record->externalmodel;
        $this->citation = source_citation::from_json($record->citation);
        $this->vecstoreid = $record->vecstoreid === null ? null : (int)$record->vecstoreid;
        $this->enabled = !empty($record->enabled);
        $this->contentlength = $record->contentlength === null ? null : (int)$record->contentlength;
        $this->usermodified = (int)$record->usermodified;
        $this->timecreated = (int)$record->timecreated;
        $this->timemodified = (int)$record->timemodified;
        $this->moduleurl = null;
    }

    /**
     * Return the record id.
     *
     * @return int Record id, 0 if not stored yet.
     */
    public function get_id(): int {
        return $this->id;
    }

    /**
     * Return the course module of a module source.
     *
     * @return ?int Course module id, null for other source types.
     */
    public function get_cmid(): ?int {
        return $this->cmid;
    }

    /**
     * Set the course module of a module source.
     *
     * @param ?int $cmid Course module id, null for other source types.
     */
    public function set_cmid(?int $cmid): void {
        $this->cmid = $cmid;
        $this->moduleurl = null;
    }

    /**
     * Return the context the source belongs to.
     *
     * @return int Context id.
     */
    public function get_contextid(): int {
        return $this->contextid;
    }

    /**
     * Set the context the source belongs to.
     *
     * @param int $contextid Context id.
     */
    public function set_contextid(int $contextid): void {
        $this->contextid = $contextid;
    }

    /**
     * Return the type of the source.
     *
     * @return string One of the TYPE_* constants.
     */
    public function get_sourcetype(): string {
        return $this->sourcetype;
    }

    /**
     * Set the type of the source.
     *
     * @param string $sourcetype One of the TYPE_* constants.
     */
    public function set_sourcetype(string $sourcetype): void {
        $this->sourcetype = $sourcetype;
    }

    /**
     * Return whether the source is shared with AI.
     *
     * @return bool True if the content is readable by AI features, indexable and selectable.
     */
    public function get_enabled(): bool {
        return $this->enabled;
    }

    /**
     * Set whether the source is shared with AI.
     *
     * @param bool $enabled True to share the source with AI.
     */
    public function set_enabled(bool $enabled): void {
        $this->enabled = $enabled;
    }

    /**
     * Return the number of characters of the content of the source.
     *
     * Document sources store their content, module sources the length of their last extracted content (see
     * {@see update_contentlength()}), so the length is known without extracting the content again.
     *
     * @return ?int The number of characters, null if the content of a module source has never been extracted or the source
     *  has no content of its own (external sources).
     */
    public function get_contentlength(): ?int {
        if ($this->sourcetype === self::TYPE_DOCUMENT) {
            return \core_text::strlen((string) $this->content);
        }
        return $this->contentlength;
    }

    /**
     * Set the stored number of characters of the content of a module source, e.g. when restoring a source.
     *
     * @param ?int $contentlength The number of characters, null if the content has never been extracted.
     */
    public function set_contentlength(?int $contentlength): void {
        $this->contentlength = $contentlength;
    }

    /**
     * Return the user who last modified the source.
     *
     * @return int The user id.
     */
    public function get_usermodified(): int {
        return $this->usermodified;
    }

    /**
     * Set the user who last modified the source, the current user is used on storing if not set.
     *
     * @param int $usermodified The user id.
     */
    public function set_usermodified(int $usermodified): void {
        $this->usermodified = $usermodified;
    }

    /**
     * Return the creation time of the source.
     *
     * @return int The timestamp.
     */
    public function get_timecreated(): int {
        return $this->timecreated;
    }

    /**
     * Set the creation time of a new source, e.g. when restoring a source; the current time is used if not set.
     *
     * @param int $timecreated The timestamp.
     */
    public function set_timecreated(int $timecreated): void {
        $this->timecreated = $timecreated;
    }

    /**
     * Return the time of the last modification of the source.
     *
     * @return int The timestamp.
     */
    public function get_timemodified(): int {
        return $this->timemodified;
    }

    /**
     * Store the number of characters of the freshly extracted content of the source.
     *
     * Only writes the field (no change of timemodified/usermodified), as it is metadata and not a change of the source.
     *
     * @param int $contentlength The number of characters of the extracted content.
     */
    public function update_contentlength(int $contentlength): void {
        global $DB;

        if ($this->contentlength === $contentlength) {
            return;
        }
        $this->contentlength = $contentlength;
        if ($this->id > 0) {
            $DB->set_field('local_ai_content_sources', 'contentlength', $contentlength, ['id' => $this->id]);
        }
    }

    /**
     * Return the display name of the source.
     *
     * @return ?string Display name, null if not set.
     */
    public function get_name(): ?string {
        return $this->name;
    }

    /**
     * Set the display name of the source.
     *
     * @param ?string $name Display name, null if not set.
     */
    public function set_name(?string $name): void {
        $this->name = $name;
    }

    /**
     * Return the description of the source.
     *
     * @return ?string Description, null if not set.
     */
    public function get_description(): ?string {
        return $this->description;
    }

    /**
     * Set the description of the source.
     *
     * @param ?string $description Description, null if not set.
     */
    public function set_description(?string $description): void {
        $this->description = $description;
    }

    /**
     * Return the plain text content of a document source.
     *
     * @return ?string Content, null for other source types.
     */
    public function get_content(): ?string {
        return $this->content;
    }

    /**
     * Set the plain text content of a document source.
     *
     * @param ?string $content Content, null for other source types.
     */
    public function set_content(?string $content): void {
        $this->content = $content;
    }

    /**
     * Return the filter identifying the vectors of an external source.
     *
     * @return ?string JSON filter, null for other source types.
     */
    public function get_externalfilter(): ?string {
        return $this->externalfilter;
    }

    /**
     * Set the filter identifying the vectors of an external source.
     *
     * @param ?string $externalfilter JSON filter, null for other source types.
     */
    public function set_externalfilter(?string $externalfilter): void {
        $this->externalfilter = $externalfilter;
    }

    /**
     * Return the backend collection holding the vectors of an external source.
     *
     * @return ?string Collection name, null for other source types.
     */
    public function get_externalcollection(): ?string {
        return $this->externalcollection;
    }

    /**
     * Set the backend collection holding the vectors of an external source.
     *
     * @param ?string $externalcollection Collection name, null for other source types.
     */
    public function set_externalcollection(?string $externalcollection): void {
        $this->externalcollection = $externalcollection;
    }

    /**
     * Return the embedding model which created the vectors of an external source.
     *
     * @return ?string Model name, null for other source types.
     */
    public function get_externalmodel(): ?string {
        return $this->externalmodel;
    }

    /**
     * Set the embedding model which created the vectors of an external source.
     *
     * @param ?string $externalmodel Model name, null for other source types.
     */
    public function set_externalmodel(?string $externalmodel): void {
        $this->externalmodel = $externalmodel;
    }

    /**
     * Return the vector store instance holding the vectors of the source.
     *
     * @return ?int Vector store instance id (local_ai_manager_vecstore.id), null if not bound to an instance.
     */
    public function get_vecstoreid(): ?int {
        return $this->vecstoreid;
    }

    /**
     * Set the vector store instance holding the vectors of the source.
     *
     * @param ?int $vecstoreid Vector store instance id (local_ai_manager_vecstore.id), null if not bound to an instance.
     */
    public function set_vecstoreid(?int $vecstoreid): void {
        $this->vecstoreid = $vecstoreid;
    }

    /**
     * Return the stored citation of the source, see {@see get_effective_citation()} for the displayed one.
     *
     * @return ?source_citation Stored citation, null if not set.
     */
    public function get_citation(): ?source_citation {
        return $this->citation;
    }

    /**
     * Set the stored citation of the source.
     *
     * @param ?source_citation $citation Citation, null to remove it.
     */
    public function set_citation(?source_citation $citation): void {
        $this->citation = $citation;
    }

    /**
     * Returns the citation to display for this source, deriving sensible defaults from the source itself.
     *
     * The stored source-level citation (if any) always takes precedence. Missing fields are filled from the
     * source: an empty title falls back to the source name, and for internal module sources an empty URL is
     * derived from the related course module. External sources are expected to carry their own citation.
     * The derived values are only set on a copy, the stored citation of this source is never modified.
     * To derive the URLs of many module sources with a single query, call {@see preload_module_urls()} beforehand.
     *
     * @return source_citation the effective citation (may still be empty if nothing could be derived)
     */
    public function get_effective_citation(): source_citation {
        $citation = $this->citation !== null ? clone $this->citation : source_citation::create();

        if ($citation->get_title() === '' && !empty($this->name)) {
            $citation->set_title((string) $this->name);
        }

        if ($citation->get_url() === '' && $this->sourcetype === self::TYPE_MODULE) {
            if ($this->moduleurl === null) {
                self::preload_module_urls([$this]);
            }
            if ($this->moduleurl !== '') {
                $citation->set_url($this->moduleurl);
            }
        }

        return $citation;
    }

    /**
     * Resolves the view URLs of the course modules of module sources with a single query.
     *
     * The URLs are kept in the sources and used by {@see get_effective_citation()}.
     *
     * @param self[] $sources Sources of any type, only module sources are resolved.
     */
    public static function preload_module_urls(array $sources): void {
        global $DB;

        $cmids = [];
        foreach ($sources as $source) {
            if ($source->sourcetype !== self::TYPE_MODULE) {
                continue;
            }
            // A module source may lack its course module (e.g. inconsistent data after a restore), it then has no URL.
            $source->moduleurl = '';
            if ($source->cmid !== null) {
                $cmids[$source->cmid] = $source->cmid;
            }
        }
        if (empty($cmids)) {
            return;
        }

        [$insql, $params] = $DB->get_in_or_equal(array_values($cmids), SQL_PARAMS_NAMED, 'cm');
        $modnames = $DB->get_records_sql_menu(
            "SELECT cm.id, m.name
               FROM {course_modules} cm
               JOIN {modules} m ON m.id = cm.module
              WHERE cm.id {$insql}",
            $params
        );
        foreach ($sources as $source) {
            // Course modules which do not exist anymore are omitted by the query.
            if ($source->sourcetype === self::TYPE_MODULE && isset($modnames[$source->cmid])) {
                $source->moduleurl = (new \moodle_url('/mod/' . $modnames[$source->cmid] . '/view.php', ['id' => $source->cmid]))
                    ->out(false);
            }
        }
    }
}
