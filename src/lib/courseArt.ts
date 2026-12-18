// Photo and icon per course, used on course cards and course pages.
export const courseImage: Record<string, string | undefined> = {
  'drone-intro': '/img/pilot-flying.webp',
  'film-and-media': '/img/durban-harbour-aerial.webp',
  'survey-mapping-inspections': '/img/offshore-inspection.webp',
  'drone-dock-operations': '/img/dji-dock3-m4td.webp', // DJI press image (Simon: resellers may use DJI images)
  'drone-care-maintenance': '/img/drone-repair-workbench.webp', // Simon's own photo (Mavic 2 stripped down)
  // Stand-ins until real build photos (FPV quad / S500 Pixhawk kit) are chosen: Simon's workbench and the Focus Air classroom.
  'build-your-own-fpv-drone': '/img/drone-repair-workbench.webp',
  'build-your-own-pixhawk-drone': '/img/classroom-virginia.webp',
}

// Where to anchor each photo when it is cropped (CSS object-position).
export const courseImagePos: Record<string, string | undefined> = {
  'drone-dock-operations': '60% 74%',
  'drone-care-maintenance': '50% 56%',
  'build-your-own-fpv-drone': '50% 85%',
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

// Every poster in gallery order. Static, so the gallery shows even if the course list can't load.
export const allPosters = [
  extraPosters[0],
  { src: '/img/posters/drone-intro', title: 'Drone Intro' },
  { src: '/img/posters/film-and-media', title: 'Film and Media' },
  { src: '/img/posters/survey-mapping-inspections', title: 'Survey, Mapping and Inspections' },
  { src: '/img/posters/drone-dock-operations', title: 'Drone Dock Operations' },
  { src: '/img/posters/drone-care-maintenance', title: 'Drone Care and Maintenance' },
  extraPosters[1],
]
