// Photo and icon per course, used on course cards and course pages.
export const courseImage: Record<string, string | undefined> = {
  'drone-intro': '/img/pilot-flying.webp',
  'film-and-media': '/img/durban-harbour-aerial.webp',
  'survey-mapping-inspections': '/img/offshore-inspection.webp',
  'drone-dock-operations': '/img/dji-dock3-m4td.webp', // DJI press image (Simon: resellers may use DJI images)
  'drone-care-maintenance': '/img/drone-repair-workbench.webp', // Simon's own photo (Mavic 2 stripped down)
  'build-your-own-fpv-drone': '/img/build-fpv-drone.webp', // 250 mm quad, PX4 User Guide (CC BY 4.0)
  'build-your-own-pixhawk-drone': '/img/build-pixhawk-drone.webp', // Wiring a Pixhawk 6C, PX4 User Guide (CC BY 4.0)
}

// Photos whose licence asks for a credit; shown on the course page.
export const courseImageCredit: Record<string, { text: string; href: string } | undefined> = {
  'build-your-own-fpv-drone': { text: 'Photo: PX4 User Guide, CC BY 4.0 (cropped)', href: 'https://github.com/PX4/PX4-user_guide' },
  'build-your-own-pixhawk-drone': { text: 'Photo: PX4 User Guide, CC BY 4.0 (cropped)', href: 'https://github.com/PX4/PX4-user_guide' },
}

// Where to anchor each photo when it is cropped (CSS object-position).
export const courseImagePos: Record<string, string | undefined> = {
  'drone-dock-operations': '60% 74%',
  'drone-care-maintenance': '50% 56%',
  'build-your-own-fpv-drone': '50% 40%',
  'build-your-own-pixhawk-drone': '50% 35%',
}

// Course posters (1080x1350) from the training pack. A .jpg copy sits beside each .webp for download.
export const coursePoster: Record<string, string | undefined> = {
  'drone-intro': '/img/posters/drone-intro',
  'film-and-media': '/img/posters/film-and-media',
  'survey-mapping-inspections': '/img/posters/survey-mapping-inspections',
  'drone-dock-operations': '/img/posters/drone-dock-operations',
  'drone-care-maintenance': '/img/posters/drone-care-maintenance',
  'build-your-own-fpv-drone': '/img/posters/build-your-own-fpv-drone',
  'build-your-own-pixhawk-drone': '/img/posters/build-your-own-pixhawk-drone',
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
  { src: '/img/posters/build-your-own-fpv-drone', title: 'Build Your Own FPV Drone' },
  { src: '/img/posters/build-your-own-pixhawk-drone', title: 'Build Your Own Pixhawk Drone' },
  extraPosters[1],
]
