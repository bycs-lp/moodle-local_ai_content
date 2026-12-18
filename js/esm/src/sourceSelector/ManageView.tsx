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

/**
 * View of the source selector embedding the source management of the course.
 *
 * @module     local_ai_content/sourceSelector/ManageView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {lazy, Suspense} from 'react';
import type SourceManagerComponent from '../SourceManager';
import MoodleString from '@moodle/lms/core/String';

/**
 * The source management, only loaded once it is opened, as most users of the selector may not manage sources. The type
 * checker does not resolve dynamic imports, so the module is typed explicitly.
 */
const SourceManager = lazy(async () => import('../SourceManager') as Promise<{default: typeof SourceManagerComponent}>);

/**
 * Render the source management of the course the context belongs to. The title bar of the selector shows its title and
 * the button returning to the selectable sources.
 *
 * @param props The id of the context.
 * @returns Management UI.
 */
export function ManageView({contextId}: {contextId: number}) {
    return (
        <Suspense fallback={<div className='text-muted'><MoodleString identifier='loading' /></div>}>
            <SourceManager contextId={contextId} embedded />
        </Suspense>
    );
}
