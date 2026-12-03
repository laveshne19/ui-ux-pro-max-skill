<?php
/**
 * Home page.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

get_header();

$cats  = sk_categories();
$shop  = wc_get_page_permalink( 'shop' );
$total = (int) wp_count_posts( 'product' )->publish;

/** Find a product by id, falling back to the dearest product in a category. */
$pick = function ( $id, $cat_slug ) {
	$p = $id ? wc_get_product( $id ) : null;
	if ( $p && 'publish' === get_post_status( $p->get_id() ) ) {
		return $p;
	}
	$ids = wc_get_products( array( 'status' => 'publish', 'limit' => 1, 'category' => array( $cat_slug ), 'orderby' => 'price', 'order' => 'DESC', 'return' => 'ids' ) );
	return $ids ? wc_get_product( $ids[0] ) : null;
};
$by_cat = function ( $slug, $limit = 8 ) {
	return wc_get_products( array( 'status' => 'publish', 'limit' => $limit, 'category' => array( $slug ), 'orderby' => 'menu_order date', 'order' => 'DESC', 'return' => 'objects' ) );
};

$hero_a = $pick( 446, 'headphones' );
$hero_b = $pick( 305, 'smartwatches' );
$hero_c = $pick( 482, 'earpods' );

$featured_ids = wc_get_featured_product_ids();
$top = $featured_ids ? wc_get_products( array( 'include' => array_slice( $featured_ids, 0, 8 ), 'status' => 'publish', 'orderby' => 'include', 'return' => 'objects' ) ) : array();
if ( count( $top ) < 8 ) {
	$extra = wc_get_products( array( 'status' => 'publish', 'limit' => 8, 'orderby' => 'price', 'order' => 'DESC', 'return' => 'objects', 'exclude' => $featured_ids ? $featured_ids : array() ) );
	$top   = array_slice( array_merge( $top, $extra ), 0, 8 );
}
$tabs = array( 'all' => array( __( 'Top picks', 'shopkart' ), $top ) );
foreach ( array( 'earpods', 'smartwatches', 'adapters-power-banks' ) as $slug ) {
	$term = get_term_by( 'slug', $slug, 'product_cat' );
	if ( $term && $term->count ) {
		$short = 'adapters-power-banks' === $slug ? __( 'Power', 'shopkart' ) : $term->name;
		$tabs[ $slug ] = array( $short, $by_cat( $slug ) );
	}
}

$tile = function ( $class, $p, $label, $sub, $href, $eager ) {
	if ( ! $p ) {
		return;
	}
	$img = sk_primary_image( $p );
	echo '<a class="tile ' . esc_attr( $class ) . '" href="' . esc_url( $href ) . '"><div class="t-top"><span class="t-label">' . esc_html( $label ) . '<span class="t-sub">' . esc_html( $sub ) . '</span></span><span class="t-go">' . sk_icon( 'arrow' ) . '</span></div>'; // phpcs:ignore
	echo '<img src="' . esc_url( $img['url'] ) . '" width="' . (int) $img['w'] . '" height="' . (int) $img['h'] . '" alt="' . esc_attr( sk_card_title( $p ) ) . '"' . ( $eager ? ' fetchpriority="high"' : ' loading="lazy"' ) . ' decoding="async"></a>';
};
$term_url = function ( $slug ) {
	$t = get_term_by( 'slug', $slug, 'product_cat' );
	return $t ? get_term_link( $t ) : wc_get_page_permalink( 'shop' );
};
$brands = sk_brands();
$gw     = sk_enabled_gateways();
$tiers  = array( array( 0, 1499, __( 'Under ₹1,500', 'shopkart' ) ), array( 1500, 3999, __( '₹1,500 to ₹3,999', 'shopkart' ) ), array( 4000, 6999, __( '₹4,000 to ₹6,999', 'shopkart' ) ), array( 7000, 0, __( '₹7,000 and up', 'shopkart' ) ) );
$count_in = function ( $min, $max ) {
	$args = array( 'status' => 'publish', 'limit' => -1, 'return' => 'ids', 'min_price' => $min );
	if ( $max ) {
		$args['max_price'] = $max;
	}
	// wc_get_products has no price range arguments, so count with a meta query.
	$meta = array( array( 'key' => '_price', 'value' => $max ? array( $min, $max ) : $min, 'compare' => $max ? 'BETWEEN' : '>=', 'type' => 'NUMERIC' ) );
	$q    = new WP_Query( array( 'post_type' => 'product', 'post_status' => 'publish', 'posts_per_page' => 1, 'fields' => 'ids', 'meta_query' => $meta, 'no_found_rows' => false ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	return (int) $q->found_posts;
};
?>
<section class="hero" aria-labelledby="h1"><div class="wrap hero-grid">
	<div>
		<p class="eyebrow in"><?php echo esc_html( get_bloginfo( 'description' ) ? get_bloginfo( 'description' ) : __( 'Gadgets worth getting excited about', 'shopkart' ) ); ?></p>
		<h1 id="h1" class="in d1"><?php esc_html_e( 'Gadgets that', 'shopkart' ); ?> <mark><?php esc_html_e( 'keep up', 'shopkart' ); ?></mark> <?php esc_html_e( 'with you.', 'shopkart' ); ?></h1>
		<p class="lede in d2"><?php esc_html_e( 'Earbuds, smartwatches, headphones and power gear from Noise, boAt, JBL and Ambrane.', 'shopkart' ); ?></p>
		<div class="cta-row in d3">
			<a class="btn btn-ink" href="<?php echo esc_url( $shop ); ?>"><?php echo esc_html( sprintf( __( 'Shop all %d gadgets', 'shopkart' ), $total ) ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></a>
			<?php $e = get_term_by( 'slug', 'earpods', 'product_cat' ); if ( $e ) : ?><a class="btn btn-line" href="<?php echo esc_url( get_term_link( $e ) ); ?>"><?php esc_html_e( 'Browse earpods', 'shopkart' ); ?></a><?php endif; ?>
		</div>
		<div class="hero-facts in d3">
			<?php if ( isset( $gw['cod'] ) ) : ?><span class="pill"><?php echo sk_icon( 'cash' ); // phpcs:ignore ?><?php esc_html_e( 'Cash on delivery', 'shopkart' ); ?></span><?php endif; ?>
			<?php if ( count( $gw ) > ( isset( $gw['cod'] ) ? 1 : 0 ) ) : ?><span class="pill"><?php echo sk_icon( 'card' ); // phpcs:ignore ?><?php esc_html_e( 'Secure online payment', 'shopkart' ); ?></span><?php endif; ?>
			<?php if ( $brands ) : ?><span class="pill"><?php echo sk_icon( 'shield' ); // phpcs:ignore ?><?php echo esc_html( sprintf( _n( '%d brand', '%d trusted brands', count( $brands ), 'shopkart' ), count( $brands ) ) ); ?></span><?php endif; ?>
		</div>
	</div>
	<div class="bento">
		<?php
		$tile( 't1', $hero_a, __( 'Headphones', 'shopkart' ), __( 'Noise cancelling, long playtime', 'shopkart' ), $term_url( 'headphones' ), true );
		$tile( 't2', $hero_b, __( 'Smartwatches', 'shopkart' ), __( 'AMOLED and GPS to choose from', 'shopkart' ), $term_url( 'smartwatches' ), false );
		$tile( 't3', $hero_c, __( 'Earpods', 'shopkart' ), '', $term_url( 'earpods' ), false );
		?>
	</div>
</div></section>

<section class="sec-tight" aria-labelledby="cats-h"><div class="wrap">
	<div class="sh rv"><div><p class="eyebrow"><?php esc_html_e( 'Shop by category', 'shopkart' ); ?></p><h2 id="cats-h"><?php esc_html_e( 'Find your next favourite', 'shopkart' ); ?></h2></div><a class="link-arrow" href="<?php echo esc_url( $shop ); ?>"><?php esc_html_e( 'View everything', 'shopkart' ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></a></div>
	<div class="cats rv">
		<?php
		foreach ( $cats as $c ) :
			$rep = $c->count ? sk_rep_product( $c ) : null;
			?>
			<a class="cat<?php echo $c->count ? '' : ' soon'; ?>" href="<?php echo esc_url( get_term_link( $c ) ); ?>">
				<?php
				if ( $rep ) {
					$im = sk_primary_image( $rep );
					echo '<img src="' . esc_url( $im['url'] ) . '" width="' . (int) $im['w'] . '" height="' . (int) $im['h'] . '" alt="" loading="lazy" decoding="async">';
				} else {
					echo sk_icon( 'box' ); // phpcs:ignore
				}
				?>
				<span><?php echo $c->count ? '' : '<span class="badge">' . esc_html__( 'Coming soon', 'shopkart' ) . '</span><br>'; ?><strong><?php echo esc_html( $c->name ); ?></strong><br><small><?php echo $c->count ? esc_html( sprintf( _n( '%d product', '%d products', $c->count, 'shopkart' ), $c->count ) ) : ''; ?></small></span>
			</a>
		<?php endforeach; ?>
	</div>
</div></section>

<section class="sec" aria-labelledby="trend-h"><div class="wrap">
	<div class="sh rv"><div><p class="eyebrow"><?php esc_html_e( 'Trending now', 'shopkart' ); ?></p><h2 id="trend-h"><?php esc_html_e( 'Top picks this week', 'shopkart' ); ?></h2></div>
		<div class="tabs" role="tablist" aria-label="<?php esc_attr_e( 'Product groups', 'shopkart' ); ?>">
			<?php $i = 0; foreach ( $tabs as $k => $t ) : ?>
				<button class="tab" role="tab" id="tab-<?php echo esc_attr( $k ); ?>" aria-selected="<?php echo $i ? 'false' : 'true'; ?>" aria-controls="panel-<?php echo esc_attr( $k ); ?>" data-tab="<?php echo esc_attr( $k ); ?>" tabindex="<?php echo $i ? '-1' : '0'; ?>" type="button"><?php echo esc_html( $t[0] ); ?></button>
			<?php $i++; endforeach; ?>
		</div>
	</div>
	<div class="rv" id="trend">
		<?php $i = 0; foreach ( $tabs as $k => $t ) : ?>
			<div role="tabpanel" id="panel-<?php echo esc_attr( $k ); ?>" aria-labelledby="tab-<?php echo esc_attr( $k ); ?>"<?php echo $i ? ' hidden' : ''; ?>><ul class="pgrid"><?php echo sk_cards( $t[1], $i ? 0 : 4 ); // phpcs:ignore ?></ul></div>
		<?php $i++; endforeach; ?>
	</div>
</div></section>

<?php
$power_term = get_term_by( 'slug', 'adapters-power-banks', 'product_cat' );
$watch_term = get_term_by( 'slug', 'smartwatches', 'product_cat' );
$power      = $power_term ? sk_rep_product( $power_term ) : null;
$watch      = $watch_term ? sk_rep_product( $watch_term ) : null;
if ( $power && $watch ) :
	$pi = sk_primary_image( $power );
	$wi = sk_primary_image( $watch );
	?>
<section class="sec-tight" aria-label="<?php esc_attr_e( 'Featured collections', 'shopkart' ); ?>"><div class="wrap promos rv">
	<div class="promo ink on-ink"><span class="eyebrow"><?php esc_html_e( 'Power', 'shopkart' ); ?></span><h3><?php esc_html_e( 'Power that keeps up.', 'shopkart' ); ?></h3><p><?php echo esc_html( sk_card_title( $power ) . ' ' . __( 'and a full range of chargers, cables and power banks.', 'shopkart' ) ); ?></p><a class="btn btn-volt" href="<?php echo esc_url( get_term_link( $power_term ) ); ?>"><?php esc_html_e( 'Shop power', 'shopkart' ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></a><img src="<?php echo esc_url( $pi['url'] ); ?>" width="<?php echo (int) $pi['w']; ?>" height="<?php echo (int) $pi['h']; ?>" alt="<?php echo esc_attr( sk_card_title( $power ) ); ?>" loading="lazy" decoding="async"></div>
	<div class="promo volt"><span class="eyebrow"><?php esc_html_e( 'Smartwatches', 'shopkart' ); ?></span><h3><?php esc_html_e( 'Wrist-worthy tech.', 'shopkart' ); ?></h3><p><?php esc_html_e( 'AMOLED displays, GPS and long battery life. Pick your watch.', 'shopkart' ); ?></p><a class="btn btn-ink" href="<?php echo esc_url( get_term_link( $watch_term ) ); ?>"><?php esc_html_e( 'Shop watches', 'shopkart' ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></a><img src="<?php echo esc_url( $wi['url'] ); ?>" width="<?php echo (int) $wi['w']; ?>" height="<?php echo (int) $wi['h']; ?>" alt="<?php echo esc_attr( sk_card_title( $watch ) ); ?>" loading="lazy" decoding="async"></div>
</div></section>
<?php endif; ?>

<?php if ( $brands ) : ?>
<section class="sec" aria-labelledby="brand-h"><div class="wrap">
	<div class="sh rv"><div><p class="eyebrow"><?php esc_html_e( 'Brands', 'shopkart' ); ?></p><h2 id="brand-h"><?php esc_html_e( 'Names you know', 'shopkart' ); ?></h2></div></div>
	<div class="brands rv">
		<?php foreach ( $brands as $b ) : ?>
			<a class="brand" href="<?php echo esc_url( get_term_link( $b ) ); ?>"><strong><?php echo esc_html( sk_fix( $b->name ) ); ?></strong><small><?php echo esc_html( sprintf( _n( '%d product', '%d products', $b->count, 'shopkart' ), $b->count ) ); ?></small></a>
		<?php endforeach; ?>
	</div>
</div></section>
<?php endif; ?>

<section class="sec-tight" aria-labelledby="price-h"><div class="wrap">
	<div class="sh rv"><div><p class="eyebrow"><?php esc_html_e( 'Shop by budget', 'shopkart' ); ?></p><h2 id="price-h"><?php esc_html_e( 'Whatever you want to spend', 'shopkart' ); ?></h2></div></div>
	<div class="pricegrid rv">
		<?php foreach ( $tiers as $t ) : ?>
			<a class="pricetile" href="<?php echo esc_url( add_query_arg( array_filter( array( 'min_price' => $t[0] ? $t[0] : null, 'max_price' => $t[1] ? $t[1] : null ) ), $shop ) ); ?>"><small><?php echo esc_html( sprintf( _n( '%d product', '%d products', $count_in( $t[0], $t[1] ), 'shopkart' ), $count_in( $t[0], $t[1] ) ) ); ?></small><strong><?php echo esc_html( $t[2] ); ?></strong></a>
		<?php endforeach; ?>
	</div>
</div></section>

<section class="sec-tight" aria-label="<?php esc_attr_e( 'Why shop with us', 'shopkart' ); ?>"><div class="wrap"><div class="vals rv">
	<?php if ( isset( $gw['cod'] ) ) : ?><div class="val"><?php echo sk_icon( 'cash' ); // phpcs:ignore ?><div><strong><?php esc_html_e( 'Pay on delivery', 'shopkart' ); ?></strong><span><?php esc_html_e( 'Cash on delivery is available.', 'shopkart' ); ?></span></div></div><?php endif; ?>
	<?php if ( $gw ) : ?><div class="val"><?php echo sk_icon( 'card' ); // phpcs:ignore ?><div><strong><?php esc_html_e( 'Pay your way', 'shopkart' ); ?></strong><span><?php echo esc_html( implode( ', ', array_values( $gw ) ) ); ?></span></div></div><?php endif; ?>
	<div class="val"><?php echo sk_icon( 'box' ); // phpcs:ignore ?><div><strong><?php echo esc_html( sprintf( __( '%d gadgets live', 'shopkart' ), $total ) ); ?></strong><span><?php esc_html_e( 'Earbuds, watches, headphones and power.', 'shopkart' ); ?></span></div></div>
	<div class="val"><?php echo sk_icon( 'headset' ); // phpcs:ignore ?><div><strong><?php esc_html_e( 'Real support', 'shopkart' ); ?></strong><span><?php esc_html_e( 'Questions about an order? We are one message away.', 'shopkart' ); ?></span></div></div>
</div></div></section>

<?php
get_footer();
