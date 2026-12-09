import { Fragment, useEffect, useState } from 'react';
import {
  createDirector as createDirectorApi,
  deleteDirector as deleteDirectorApi,
  getDirectors as fetchDirectorsApi,
  getMovies,
  updateDirector as updateDirectorApi,
} from '../../utils/api';
import {
  getDirectorDependencies,
  getNextNumericId,
  isValidOptionalInt,
} from '../../utils/validators';
import HudFilterBar from '../HudFilterBar';
import DirectorItem from './DirectorItem';

export default function Directors() {
  const [directors, setDirectors] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nationality, setNationality] = useState('');
  const [birthyear, setBirthyear] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [nationalityFilter, setNationalityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('id');
  const [viewMode, setViewMode] = useState('grid');
  const [expandedId, setExpandedId] = useState(null);

  const getDirectors = async () => {
    try {
      const [directorsData, moviesData] = await Promise.all([
        fetchDirectorsApi(),
        getMovies(),
      ]);
      setDirectors(Array.isArray(directorsData) ? directorsData : []);
      setMovies(Array.isArray(moviesData) ? moviesData : []);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load directors.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getDirectors();
  }, []);

  const handleAddDirector = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (!firstName.trim() || !lastName.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'First name and last name are required.',
      });
      return;
    }

    if (!isValidOptionalInt(birthyear, 1800, 2100)) {
      setStatusMessage({
        type: 'error',
        text: 'Birth year must be an integer between 1800 and 2100.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const nextDirectorId = getNextNumericId(directors, 'directorId');
      await createDirectorApi({
        directorId: nextDirectorId,
        firstName: firstName.trim().slice(0, 100),
        lastName: lastName.trim().slice(0, 100),
        nationality: nationality.trim().slice(0, 100),
        birthyear: birthyear.trim() === '' ? null : Number(birthyear),
      });

      setFirstName('');
      setLastName('');
      setNationality('');
      setBirthyear('');
      setStatusMessage({
        type: 'success',
        text: `Director created successfully (ID ${nextDirectorId}).`,
      });
      await getDirectors();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create director.' });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteDirector = async (id, directorObj) => {
    setStatusMessage({ type: '', text: '' });
    const depCheck = getDirectorDependencies(directorObj.directorId, movies);
    if (depCheck.blocked) {
      setStatusMessage({ type: 'error', text: depCheck.message });
      return;
    }

    try {
      await deleteDirectorApi(id);
      setStatusMessage({
        type: 'success',
        text: `Deleted director "${directorObj.firstName} ${directorObj.lastName}".`,
      });
      await getDirectors();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete director.' });
    }
  };

  const updateDirector = async (id, updates) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await updateDirectorApi(id, updates);
      setStatusMessage({ type: 'success', text: 'Director updated successfully.' });
      await getDirectors();
      return true;
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update director.' });
      return false;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5">
        <div className="hud-card-light border border-[#0A0A0C]/15 p-6 hud-chamfer">
          <div className="hud-metallic-bar h-1.5 -mx-6 -mt-6 mb-5 border-b border-[#0A0A0C]/10" />
          <p className="font-display text-[11px] tracking-[0.2em] uppercase text-[#E10600] mb-1">
            Create Record
          </p>
          <h3 className="font-display text-lg font-bold text-[#0A0A0C] mb-5">
            Add Director
          </h3>

          <form onSubmit={handleAddDirector} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Last Name *
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Nationality
                </label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="Nationality"
                  className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Birth Year
                </label>
                <input
                  type="number"
                  value={birthyear}
                  onChange={(e) => setBirthyear(e.target.value)}
                  placeholder="YYYY"
                  className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
            </div>

            {statusMessage.text && (
              <p
                className={`text-xs px-3 py-2 border ${
                  statusMessage.type === 'error'
                    ? 'text-[#E10600] bg-[#E10600]/8 border-[#E10600]/25'
                    : 'text-[#0A0A0C] bg-[#ECEEF2] border-[#0A0A0C]/20'
                }`}
              >
                {statusMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.16em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Add Director'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {(() => {
          const normalizedQuery = searchQuery.trim().toLowerCase();
          const nationalities = Array.from(
            new Set(
              directors
                .map((d) => String(d.nationality || '').trim())
                .filter(Boolean)
            )
          ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

          const hasActiveFilters =
            normalizedQuery !== '' || nationalityFilter !== 'all' || sortBy !== 'id';

          const filmCount = (did) =>
            movies.filter((m) => Number(m.directorId) === Number(did)).length;

          const filteredDirectors = directors
            .filter((director) => {
              if (
                nationalityFilter !== 'all' &&
                String(director.nationality || '').trim() !== nationalityFilter
              ) {
                return false;
              }
              if (!normalizedQuery) return true;
              const haystack = [
                director.firstName,
                director.lastName,
                `${director.firstName || ''} ${director.lastName || ''}`,
                director.nationality,
                director.birthyear,
                director.directorId,
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
              return haystack.includes(normalizedQuery);
            })
            .sort((a, b) => {
              if (sortBy === 'name') {
                return `${a.firstName || ''} ${a.lastName || ''}`.localeCompare(
                  `${b.firstName || ''} ${b.lastName || ''}`,
                  undefined,
                  { sensitivity: 'base' }
                );
              }
              if (sortBy === 'most-films') {
                const diff = filmCount(b.directorId) - filmCount(a.directorId);
                if (diff !== 0) return diff;
              }
              if (sortBy === 'birthyear') {
                return (Number(a.birthyear) || 9999) - (Number(b.birthyear) || 9999);
              }
              return Number(a.directorId) - Number(b.directorId);
            });

          const resetFilters = () => {
            setSearchQuery('');
            setNationalityFilter('all');
            setSortBy('id');
          };

          return (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-[#0A0A0C]/15">
                <h3 className="font-display text-sm font-bold tracking-[0.16em] uppercase text-[#0A0A0C]">
                  Directors ({hasActiveFilters ? `${filteredDirectors.length} / ${directors.length}` : directors.length})
                </h3>
              </div>

              {!loading && directors.length > 0 && (
                <HudFilterBar
                  searchId="manage-directors-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Search directors by name, nationality, or birth year..."
                  filteredCount={filteredDirectors.length}
                  totalCount={directors.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  compact
                >
                  <select
                    aria-label="Filter directors by nationality"
                    value={nationalityFilter}
                    onChange={(e) => setNationalityFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="all">All Nationalities</option>
                    {nationalities.map((nat) => (
                      <option key={nat} value={nat}>
                        {nat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort directors"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="ml-auto px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs font-display tracking-[0.08em] uppercase text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="id">Sort: ID</option>
                    <option value="name">Sort: Name (A–Z)</option>
                    <option value="most-films">Sort: Most Films</option>
                    <option value="birthyear">Sort: Birth Year</option>
                  </select>
                </HudFilterBar>
              )}

              {loading ? (
                <p className="text-sm text-[#555963] py-6">Loading directors...</p>
              ) : directors.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">No directors yet</p>
                  <p className="text-xs text-[#555963]">Create your first director using the form.</p>
                </div>
              ) : filteredDirectors.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No matching directors
                  </p>
                  <p className="text-xs text-[#555963] mb-4">
                    Adjust your search query or nationality filter.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer hud-chamfer-sm"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : viewMode === 'list' ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 hud-chamfer overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="hud-metallic-bar border-b border-[#0A0A0C]/12 font-display text-[10px] tracking-[0.18em] uppercase text-[#555963]">
                          <th className="py-3 px-4 whitespace-nowrap">ID</th>
                          <th className="py-3 px-4 whitespace-nowrap">Director</th>
                          <th className="py-3 px-4 whitespace-nowrap">Nationality</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Born</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Films</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                        {filteredDirectors.map((director) => {
                          const count = filmCount(director.directorId);
                          const isExpanded = expandedId === director.id;
                          return (
                            <Fragment key={director.id}>
                              <tr className="hover:bg-[#F7F8FA] transition-colors">
                                <td className="py-3 px-4 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-middle">
                                  #{director.directorId}
                                </td>
                                <td className="py-3 px-4 font-medium text-[#0A0A0C] whitespace-nowrap align-middle">
                                  {director.firstName} {director.lastName}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#555963] whitespace-nowrap align-middle">
                                  {director.nationality || '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs text-[#555963] tabular-nums whitespace-nowrap align-middle">
                                  {director.birthyear ?? '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs text-[#0A0A0C] tabular-nums whitespace-nowrap align-middle">
                                  {count}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap align-middle">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedId(isExpanded ? null : director.id)}
                                    aria-expanded={isExpanded}
                                    className={`px-2.5 py-1 text-[10px] font-display tracking-[0.14em] uppercase transition-colors cursor-pointer hud-chamfer-sm ${
                                      isExpanded
                                        ? 'bg-[#0A0A0C] text-white'
                                        : 'border border-[#0A0A0C]/20 text-[#0A0A0C] hover:border-[#E10600] hover:text-[#E10600]'
                                    }`}
                                  >
                                    {isExpanded ? 'Close' : 'Manage'}
                                  </button>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr>
                                  <td colSpan={6} className="p-3 bg-[#F7F8FA]">
                                    <DirectorItem
                                      director={director}
                                      directorList={directors}
                                      onDelete={deleteDirector}
                                      onUpdate={updateDirector}
                                    />
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredDirectors.map((director) => (
                    <DirectorItem
                      key={director.id}
                      director={director}
                      directorList={directors}
                      onDelete={deleteDirector}
                      onUpdate={updateDirector}
                    />
                  ))}
                </div>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
