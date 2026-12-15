// Photo and icon per course, used on course cards and course pages.
export const courseImage: Record<string, string | undefined> = {
  'drone-intro': '/img/pilot-flying.webp',
  'film-and-media': '/img/durban-harbour-aerial.webp',
  'survey-mapping-inspections': '/img/offshore-inspection.webp',
  'drone-care-maintenance': '/img/classroom-virginia.webp',
}

// Course posters (1080x1350) from the training pack. A .jpg copy sits beside each .webp for download.
export const coursePoster: Record<string, string | undefined> = {
  'drone-intro': '/img/posters/drone-intro',
  'film-and-media': '/img/posters/film-and-media',
  'survey-mapping-inspections': '/img/posters/survey-mapping-inspections',
  'drone-dock-operations': '/img/posters/drone-dock-operations',
  'drone-care-maintenance': '/img/posters/drone-care-maintenance',
}

export const extraPosters = [
  { src: '/img/posters/course-range', title: 'The course range' },
  { src: '/img/posters/basic-or-advanced', title: 'Basic or Advanced?' },
]
