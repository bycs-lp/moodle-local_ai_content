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

namespace local_ai_content\route\schema;

use core\param;
use core\router\schema\objects\scalar_type;
use core\router\schema\specification;

/**
 * A scalar value of the REST API documented with its meaning, its nullability and its allowed values.
 *
 * The core scalar type only documents the type, but the REST style guide requires nullable fields to include null in the
 * permitted types and all enum values to be documented.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class typed_scalar extends scalar_type {
    /**
     * @var string The meaning of the value.
     *
     * Not named $description: Moodle 6.0 declares a property of that name in type_base, Moodle 5.3 does not.
     */
    private readonly string $valuedescription;

    /**
     * Constructor.
     *
     * @param param $type The type of the value.
     * @param string $description The meaning of the value.
     * @param bool $required Whether the value must not be null in a request.
     */
    public function __construct(
        param $type,
        string $description = '',
        bool $required = false,
        /** @var bool Whether the value may be null. */
        private readonly bool $nullable = false,
        /** @var string[] The allowed values, empty for any value of the type. */
        private readonly array $enum = [],
    ) {
        parent::__construct(type: $type, required: $required);
        $this->valuedescription = $description;
    }

    #[\Override]
    public function get_openapi_description(specification $api, ?string $path = null): ?\stdClass {
        $data = parent::get_openapi_description($api, $path);
        if ($this->valuedescription !== '') {
            $data->description = $this->valuedescription;
        }
        if (!empty($this->enum)) {
            $data->enum = $this->nullable ? [...$this->enum, null] : $this->enum;
        }
        if ($this->nullable) {
            $data->type = [$data->type, 'null'];
        }
        return $data;
    }
}

