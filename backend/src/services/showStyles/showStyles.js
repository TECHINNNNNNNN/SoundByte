// What people can choose for a show. The first of each is what older shows have.
export const LANGUAGES = ['english', 'thai']
export const MOODS = ['news', 'friends', 'spicy']

// HOST is always the woman and GUEST the man. The street pair is our own, made by Google
// from a written description, so these voices only work with our Google project.
export const HOSTS = {
  classic: {
    languages: ['english', 'thai'],
    speakers: [{ name: 'HOST', voice: 'Kore' }, { name: 'GUEST', voice: 'Puck' }]
  },
  street: {
    languages: ['thai'],
    ownVoices: true,
    speakers: [{ name: 'HOST', voice: 'voice_i5otluzzbx14' }, { name: 'GUEST', voice: 'voice_3rmzxq4udayv' }]
  }
}
