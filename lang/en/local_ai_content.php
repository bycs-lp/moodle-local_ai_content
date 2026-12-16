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

/**
 * Lang strings for local_ai_content - EN.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

$string['ai_content:managesources'] = 'Manage the content available to AI and make it searchable';
$string['ai_content:selectsources'] = 'Select the AI content sources used in a context';
$string['ai_content:testextraction'] = 'Test the AI text extraction service via admin UI';
$string['ai_content:useglobalsources'] = 'Use global AI content sources for retrieval';
$string['ai_content:usesource'] = 'Use AI content sources for retrieval';
$string['aicontent'] = 'AI Content';
$string['backend'] = 'AI backend';
$string['backend_core_ai_subsystem'] = 'Moodle Core AI Subsystem';
$string['backend_desc'] = 'Select the AI backend to use for text extraction from images and documents.';
$string['backend_local_ai_manager'] = 'Local AI Manager';
$string['bulk_index'] = 'Make searchable or update';
$string['bulk_selectedcount'] = '{$a} selected';
$string['bulk_share'] = 'Make available to AI';
$string['bulk_stopsharing'] = 'Make unavailable to AI';
$string['cachettl'] = 'Cache lifetime (days)';
$string['cachettl_desc'] = 'Number of days to keep extracted text in the cache before cleanup. Set to 0 to disable caching.';
$string['documentfile'] = 'File';
$string['documentfile_invalid'] = 'The file is too large or its text cannot be read by AI features. Supported file types: {$a}';
$string['documentmaxbytes'] = 'Maximum size of document files';
$string['documentmaxbytes_desc'] = 'Maximum size of a file a document for AI features is created from. The upload limits of the site and the course apply in addition.';
$string['embeddingbatchsize'] = 'Chunks per embedding request';
$string['embeddingbatchsize_desc'] = 'Number of text chunks of a source sent to the embedding model in one request when indexing a source. Larger values index large sources faster with fewer requests. The value must not exceed the maximum number of inputs per request of the embedding endpoint (for example 16 for older Azure OpenAI API versions, 32 by default for Hugging Face Text Embeddings Inference). Batches exceeding the token limit of the endpoint are split automatically.';
$string['error_ainotavailable'] = 'AI text extraction service is currently not available.';
$string['error_airequestfailed'] = 'AI text extraction request failed: {$a}';
$string['error_cannottestextraction'] = 'You do not have the required capability to test text extraction.';
$string['error_conversionfailed'] = 'Document conversion to text failed: {$a}';
$string['error_deleteembeddingsfailed'] = 'The searchable version of the content could not be removed: {$a}';
$string['error_documentfilemissing'] = 'The file of the document does not exist anymore.';
$string['error_embeddingrequestcode'] = 'The request to the AI service failed with status code {$a}.';
$string['error_fieldinvalid'] = 'The field "{$a}" has an invalid value.';
$string['error_fieldreadonly'] = 'The field "{$a}" cannot be changed.';
$string['error_fieldrequired'] = 'The field "{$a}" is required.';
$string['error_filenotreadable'] = 'The file "{$a}" could not be read.';
$string['error_ittnotsupported'] = 'The configured AI backend does not support image-to-text extraction.';
$string['error_modulenotfound'] = 'The activity does not exist anymore.';
$string['error_modulenotshared'] = 'The content of this activity has not been made available to AI.';
$string['error_modulenotsupported'] = 'The content of this activity cannot be read, because its type or file type is not supported, e.g. because no document converter for the file type is configured.';
$string['error_noembeddingmodel'] = 'The content cannot be made searchable, because no AI tool for searching content has been set up for you. Please contact your tenant manager.';
$string['error_novecstore'] = 'The content cannot be made searchable, because no storage for searchable content has been set up.';
$string['error_pdfrenderingunavailable'] = 'PDF page rendering is unavailable because the pdftoppm binary is not configured or not executable.';
$string['error_ragembeddingfailed'] = 'The selected sources could not be searched, because the request to the AI service failed: {$a}';
$string['error_ragembeddinginvalid'] = 'The selected sources could not be searched, because the AI service returned an invalid result. Please contact your tenant manager.';
$string['error_ragqueryfailed'] = 'The selected sources could not be searched, because the storage for searchable content could not be reached. Please contact your tenant manager.';
$string['error_readembeddingsfailed'] = 'The searchable version of the content could not be read: {$a}';
$string['error_storeembeddingsfailed'] = 'The searchable version of the content could not be saved: {$a}';
$string['error_unsupportedfiletype'] = 'File type not supported for text extraction: {$a}';
$string['extractionprompt'] = 'Extraction prompt';
$string['extractionprompt_default'] = 'Return the text that is written on the image/document. Do not wrap any explanatory text around. Return only the bare content. If the image/document contains graphics, charts or embedded images, add a precise description of them and document in the extracted text in a clear way that this is an image/graphics/chart description.';
$string['extractionprompt_desc'] = 'The prompt sent to the AI backend when extracting text from images or documents. The AI receives this instruction together with the encoded file content.';
$string['filename'] = 'File name';
$string['filter_label'] = 'Filter sources';
$string['filter_nomatch'] = 'No source matches the filter.';
$string['filter_placeholder'] = 'Filter by name, type or section';
$string['fullcontenttotalwarnchars'] = 'Warning length of all complete contents';
$string['fullcontenttotalwarnchars_desc'] = 'Number of characters above which the source selection warns that the sources whose complete content is added to every AI request are too long in total. Long contents make requests slower and more expensive, and the AI may overlook details. 0 disables the warning.';
$string['fullcontentwarnchars'] = 'Warning length of a complete content';
$string['fullcontentwarnchars_desc'] = 'Number of characters above which the source selection warns that a source is too long to add its complete content to every AI request (about 3000 characters correspond to one page). 0 disables the warning.';
$string['indexingerror_embeddingrequestfailed'] = 'Could not be made searchable, because the request to the AI service failed: {$a}';
$string['indexingerror_modelchanged'] = 'Could not be made searchable, because the AI tool "{$a}" is no longer set up for the person who started it.';
$string['indexingerror_nocontent'] = 'Could not be made searchable, because no text could be read from the content.';
$string['indexingerror_notsupported'] = 'Could not be made searchable, because this type of content is not supported.';
$string['indexingnotavailable_novecstore'] = 'Content you make available to AI can be used by AI features. However, it cannot be made searchable at the moment, because no storage for searchable content has been set up for your tenant yet. Content that is already searchable can still be searched. If you need this, please contact your tenant manager.';
$string['indexingstatus_extracting'] = 'Reading the text of the file';
$string['indexingstatus_failed'] = 'Could not be made searchable';
$string['indexingstatus_idle'] = 'Not searchable';
$string['indexingstatus_indexed'] = 'Searchable';
$string['indexingstatus_outdated'] = 'Content changed, needs to be made searchable again';
$string['indexingstatus_queued'] = 'Waiting to be made searchable';
$string['indexingstatus_running'] = 'Being made searchable';
$string['indexretry'] = 'Try again';
$string['indexupdate'] = 'Update';
$string['indexwithmymodel'] = 'Make searchable for me as well';
$string['makesearchable'] = 'Make searchable';
$string['manager_actionerror'] = 'The action could not be performed: {$a}';
$string['manager_activitieshint'] = 'Only activities whose content can be read by AI are listed. Files of a type that cannot be read, e.g. because no document converter for it is configured, are not listed, unless they have already been made available to AI.';
$string['manager_column_activity'] = 'Activity';
$string['manager_column_document'] = 'Document';
$string['manager_column_lastindexed'] = 'Made searchable on';
$string['manager_column_shared'] = 'Available to AI';
$string['manager_coursedocumentshint'] = 'Documents you add directly for the AI, for example a summary or a glossary. They can be used in this course.';
$string['manager_createdocument'] = 'Create document';
$string['manager_deletedocument'] = 'Delete document';
$string['manager_deletedocument_confirm'] = 'Do you really want to delete the document "{$a}"? It can no longer be used by AI features afterwards.';
$string['manager_deletesource'] = 'Delete "{$a}"';
$string['manager_documentfile_choose'] = 'Upload file';
$string['manager_documentfile_download'] = 'Download "{$a}"';
$string['manager_documentfile_hint'] = 'The text of the file is read when the document is made searchable. It can be previewed afterwards, but not edited.';
$string['manager_documentfile_remove'] = 'Remove file';
$string['manager_documentfile_replace'] = 'Replace file';
$string['manager_documentfile_visibility'] = 'Everyone who may use this document with AI features (for example the participants of the course) can download the file, not only on this page.';
$string['manager_editdocument'] = 'Edit document';
$string['manager_editsource'] = 'Edit "{$a}"';
$string['manager_globaldocumentshint'] = 'Documents for the AI that can be used in all courses.';
$string['manager_indexerror'] = 'The content could not be made searchable: {$a}';
$string['manager_loaderror'] = 'The sources could not be loaded: {$a}';
$string['manager_modulenotreadable'] = 'The content of this activity cannot be read by AI anymore, e.g. because no document converter for its file type is configured. Stop making it available to AI to remove it from the sources.';
$string['manager_noactivities'] ='This course has no activities whose content can be read by AI.';
$string['manager_sharesource'] = 'Make "{$a}" available to AI';
$string['manager_statuschanged'] = '{$a->name}: {$a->status}';
$string['manager_statuschangedcount'] = 'The status of {$a} sources has changed.';
$string['managesources_intro'] = 'Here you decide which content of this course the AI may use. Only content that is available to AI can be selected as a source in the AI features of the course. Where possible, it is also made searchable automatically: the AI can then look up the passages matching a request instead of reading the whole content.';
$string['managesources_personaldatainfo'] = 'As soon as you make content available to AI, it is sent to an external AI system to make it searchable. After that, it or parts of it are sent to external AI systems again whenever AI features use it as a source. Please check carefully beforehand whether the content contains personal data (such as names, grades or other information about students or colleagues). Ideally, only make content available to AI that contains no personal data.';
$string['managesourcespage'] = 'Manage AI sources';
$string['pluginname'] = 'AI Content Manager';
$string['preview_document_show'] = 'Show the text of "{$a}"';
$string['preview_document_title'] = 'Text: {$a}';
$string['preview_empty'] = 'No text available.';
$string['preview_loaderror'] = 'The text could not be loaded: {$a}';
$string['preview_loading'] = 'Loading text …';
$string['preview_notsearchable'] = 'The preview is available once the content has been made searchable.';
$string['preview_outdated'] = 'The content has changed since it was made searchable. The preview shows the searchable version.';
$string['preview_show'] = 'Preview the text of "{$a}"';
$string['preview_title'] = 'Searchable text: {$a}';
$string['privacy:metadata:cache'] = 'Text extracted from files processed by AI features is cached by the content hash of the file. The cache contains no reference to a user and is removed when no file with this content remains or when the cache lifetime expires. If the cache lifetime is 0, nothing is cached.';
$string['privacy:metadata:cache:contenthash'] = 'The SHA1 content hash of the file the text was extracted from.';
$string['privacy:metadata:cache:extractedcontent'] = 'The full text extracted from the file, which may contain personal data.';
$string['privacy:metadata:cache:timecreated'] = 'The time the cache entry was created.';
$string['privacy:metadata:index'] = 'The index of a source for an embedding model, which makes the source searchable. It stores the user who started the last indexing run. The index belongs to the source and is kept when the user is deleted, only the reference to the user is removed.';
$string['privacy:metadata:index:embeddingmodel'] = 'The embedding model the source is indexed with.';
$string['privacy:metadata:index:usermodified'] = 'The user who started the last indexing run.';
$string['privacy:metadata:selection'] = 'The sources selected for a context. The selection belongs to the context and is used by all of its users, it is kept when the user who changed it is deleted, only the reference to the user is removed.';
$string['privacy:metadata:selection:mode'] = 'How the selected source is added to AI requests.';
$string['privacy:metadata:sourceid'] = 'The source.';
$string['privacy:metadata:sources'] = 'The sources available to AI (activities, documents and external sources). A source belongs to its context and is used by all of its users, it is kept when the user who changed it is deleted, only the reference to the user is removed.';
$string['privacy:metadata:sources:name'] = 'The name of the source.';
$string['privacy:metadata:timecreated'] = 'The time the record was created.';
$string['privacy:metadata:timemodified'] = 'The time the record was last modified.';
$string['privacy:metadata:usermodified'] = 'The user who last modified the record.';
$string['ragmaxretrievedchars'] = 'Maximum length of retrieved content';
$string['ragmaxretrievedchars_desc'] = 'Default maximum number of characters of the source excerpts added to an AI request. The most relevant excerpts are added until this length is reached. Only the text of the excerpts retrieved from the selected sources counts, not the whole prompt (user prompt, conversation history and instructions come on top). Larger values give the AI more context, but make requests more expensive and slower. Plugins can override this value per request (request option "maxretrievedchars").';
$string['rootsettingsources'] = 'Include AI sources';
$string['searchableforothermodels'] = 'Searchable, but not yet with the AI tools set up for you ({$a}). To look up passages in it yourself, make it searchable for you as well.';
$string['searchnotavailable'] = 'Content you make available to AI can be used by AI features. However, searching in this content is currently not available to you. This means that the AI cannot look up matching passages in it by itself, it can only read the complete content. If you need this, please contact your tenant manager.';
$string['selectall'] = 'Select all';
$string['selectedsourcesoutdated'] = 'At least one selected source has changed since it was made searchable. The AI may use outdated content.';
$string['selector_addsource'] = 'Add sources from another course';
$string['selector_choosecourse'] = 'Add sources from another course';
$string['selector_course'] = 'Course';
$string['selector_courseactivities'] = 'Course activities';
$string['selector_coursedocuments'] = 'Course documents';
$string['selector_coursesearch'] = 'Search courses';
$string['selector_coursesearch_nocourse'] = 'No course selected';
$string['selector_coursesearch_toomany'] = 'Too many courses ({$a}) to show. Refine your search.';
$string['selector_discard'] = 'Discard changes';
$string['selector_discardchanges_confirm'] = 'You have changed the selection of the sources, but not saved it yet. Do you want to discard your changes?';
$string['selector_dontsave'] = 'Don\'t save';
$string['selector_externalsources'] = 'Sources from other courses';
$string['selector_fullwarning'] = 'Very long: the AI may overlook details and answers get slower. "Look up" is usually the better choice.';
$string['selector_globaldocuments'] = 'Global documents';
$string['selector_help_heading'] = 'Read fully or look up – what is the difference?';
$string['selector_help_tip'] = 'If you are unsure: use "Look up". It works for short and long content.';
$string['selector_intro'] = 'Choose which content the AI may use. For every selected source you can decide how the AI uses it.';
$string['selector_invalidselection'] = 'The selection of the sources is invalid. Please select the sources again.';
$string['selector_launcher'] ='Select the sources of the AI';
$string['selector_loadcourseserror'] = 'The courses could not be loaded.';
$string['selector_loaderror'] = 'The sources could not be loaded.';
$string['selector_loadimportsourceserror'] = 'The sources of the selected course could not be loaded.';
$string['selector_loading'] = 'Loading sources …';
$string['selector_managesources'] = 'Make more content available';
$string['selector_mode'] = 'How should the AI use "{$a}"?';
$string['selector_mode_full'] = 'Read fully';
$string['selector_mode_full_help'] = 'The AI receives the complete content with every request. Best for short texts such as tasks, instructions or rules: nothing is overlooked. With long texts the AI gets slower and may overlook details.';
$string['selector_mode_full_unavailable'] = 'This source cannot be read fully, because its content is only available for looking up.';
$string['selector_mode_search'] = 'Look up';
$string['selector_mode_search_help'] = 'For every request the AI looks up the passages matching it and only reads these. Best for long texts such as scripts or curricula: the AI stays fast, but only sees parts of the content.';
$string['selector_mode_search_unavailable'] = 'This source cannot be looked up yet, because it is not searchable yet. It can be made searchable on the page "Manage AI sources" of its course.';
$string['selector_nocourseactivities'] = 'No activities of the course have been made available to AI yet.';
$string['selector_nocoursedocuments'] = 'No course documents available.';
$string['selector_nocourses'] = 'No other courses with usable sources found.';
$string['selector_noexternalsources'] = 'No sources from other courses added.';
$string['selector_noglobaldocuments'] = 'No global documents available.';
$string['selector_nosources'] = 'There is nothing to select yet: content first has to be made available to AI before it can be selected here. Please ask the teachers of the course to do so on the page "Manage AI sources".';
$string['selector_nosources_manage'] = 'There is nothing to select yet: content first has to be made available to AI before it can be selected here. Use "Make more content available" at the top to do so.';
$string['selector_readonly_none'] = 'No content has been selected for the AI.';
$string['selector_removesource'] = 'Remove source "{$a}"';
$string['selector_saveerror'] = 'The selection could not be saved.';
$string['selector_saving'] = 'Saving …';
$string['selector_selectedcount'] = '{$a->selected} of {$a->total} selected';
$string['selector_selectgroup'] = 'Select all sources of "{$a}"';
$string['selector_size_lessthanpage'] = 'less than 1 page';
$string['selector_size_page'] = 'about 1 page';
$string['selector_size_pages'] = 'about {$a} pages';
$string['selector_size_unknown'] = 'Size unknown';
$string['selector_size_unknown_help'] = 'The size is known as soon as the content has been read once, for example when it is made searchable or used by the AI for the first time.';
$string['selector_title'] = 'Select the sources of the AI';
$string['selector_title_readonly'] = 'Sources of the AI';
$string['selector_toggle'] = 'Show or hide the sources of "{$a}"';
$string['selector_totalwarning'] = 'The sources read fully are very long in total ({$a}). The AI gets slower and may overlook details. Switch long sources to "Look up".';
$string['selector_unsavedchanges'] = 'Unsaved changes';
$string['selector_unsavedchanges_confirm'] = 'You have changed the selection of the sources, but not saved it yet. Do you want to save your changes?';
$string['selectsource'] = 'Select "{$a}"';
$string['sharednotsearchable'] = 'Not searchable';
$string['sharednotsearchable_desc'] = 'The AI can only read this content fully, it cannot look up matching passages in it.';
$string['source_read_scope_desc'] = 'Allows reading the AI sources of courses, whether they are searchable and the sources selected for contexts.';
$string['source_read_scope_summary'] = 'View AI sources';
$string['source_write_scope_desc'] = 'Allows making content available to AI, managing documents, making sources searchable and changing the sources selected for contexts.';
$string['source_write_scope_summary'] = 'Manage AI sources';
$string['sourceoutdated'] = 'Outdated';
$string['sourceoutdated_desc'] = 'The content has changed since it was made searchable. Until it is made searchable again, the AI uses the old content.';
$string['sourcetype_document'] = 'Document';
$string['sourcetype_external'] = 'External source';
$string['task_cleanupcache'] = 'Clean up expired text extraction cache entries';
$string['task_cleanupsourceselections'] = 'Clean up source selections of deleted contexts';
$string['test_extraction'] = 'Test text extraction';
$string['test_extraction_contenthash'] = 'Content hash';
$string['test_extraction_desc'] = 'Upload a file to test whether the text extraction works correctly with the configured AI backend.';
$string['test_extraction_duration'] = 'Extraction time';
$string['test_extraction_file'] = 'File to extract';
$string['test_extraction_fileinfo'] = 'File information';
$string['test_extraction_filesize'] = 'File size';
$string['test_extraction_log'] = 'Processing log';
$string['test_extraction_mimetype'] = 'MIME type';
$string['test_extraction_nofile'] = 'No file was uploaded.';
$string['test_extraction_property'] = 'Property';
$string['test_extraction_result'] = 'Extracted text';
$string['test_extraction_submit'] = 'Extract text';
$string['test_extraction_supported'] = 'Supported';
$string['test_extraction_supportedext'] = 'Supported extensions';
$string['test_extraction_upload'] = 'Upload file';
$string['test_extraction_value'] = 'Value';
$string['uninstall_vectorsnotdeleted'] = 'The vectors in the vector database with id {$a->vecstoreid} could not be deleted ({$a->error}). They contain the original texts of the sources and have to be deleted manually.';
$string['vecstoreusage_externalsources'] = '{$a} external sources reference this vector database. They will be disabled.';
$string['vecstoreusage_sources'] = '{$a} activities and documents are indexed in this vector database. They will be reset to "not indexed".';
