// Free placeholder photography from Unsplash (unsplash.com/license).
// The admin can replace any of these by uploading their own images.

const u = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`

export const STOCK = {
  hero: u('1724709972210-4beb408de580', 2200),
  editorial: u('1754577060025-9b0831bdc554', 1600),
  heroSlides: {
    women: u('1646961163665-e26b94dda2e6', 2200),
    men: u('1621061415651-2b7fa415360b', 2200),
    evening: u('1586693231040-e89840e7d805', 2200),
    footwear: u('1593032470861-4509830938cb', 2200),
  },
  categories: {
    Women: u('1646961163665-e26b94dda2e6', 900),
    Men: u('1621061415651-2b7fa415360b', 900),
    Footwear: u('1593032470861-4509830938cb', 900),
    Accessories: u('1612902456551-333ac5afa26e', 900),
  },
}
