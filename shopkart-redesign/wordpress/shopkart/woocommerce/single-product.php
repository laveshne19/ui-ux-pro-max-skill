<?php
/**
 * Single product page.
 *
 * @package shopkart
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();
	global $product;
	$product = wc_get_product( get_the_ID() );
	if ( ! $product ) {
		continue;
	}

	list( $name, $sub ) = sk_title_parts( $product );
	$brand      = sk_brand_name( $product );
	$brand_link = sk_brand_link( $product );
	$images     = sk_gallery_images( $product );
	$main       = $images[0];
	$parsed     = sk_parse_description( $product );
	$cats       = get_the_terms( $product->get_id(), 'product_cat' );
	$cat        = ( is_array( $cats ) && $cats ) ? $cats[0] : null;
	$gw         = sk_enabled_gateways();
	$online     = $gw;
	unset( $online['cod'] );

	$crumbs = array( array( __( 'Home', 'shopkart' ), home_url( '/' ) ) );
	if ( $cat ) {
		$crumbs[] = array( sk_fix( $cat->name ), get_term_link( $cat ) );
	}
	$crumbs[] = array( $name, '' );
	sk_breadcrumbs( $crumbs );
	?>
	<div class="wrap">
		<?php do_action( 'woocommerce_before_single_product' ); ?>
		<div class="pdp" id="product-<?php the_ID(); ?>" data-id="<?php the_ID(); ?>">
			<div class="gal">
				<div class="panel<?php echo ! empty( $main['dark'] ) ? ' is-dark' : ''; ?>" id="galMain">
					<img id="galImg" class="pimg<?php echo $main['opaque'] ? ' opaque' : ''; ?> big" src="<?php echo esc_url( $main['url'] ); ?>" width="<?php echo (int) $main['w']; ?>" height="<?php echo (int) $main['h']; ?>" alt="<?php echo esc_attr( $name ); ?>" fetchpriority="high" decoding="async">
				</div>
				<?php if ( count( $images ) > 1 ) : ?>
					<div class="thumbs" role="group" aria-label="<?php esc_attr_e( 'Product images', 'shopkart' ); ?>">
						<?php foreach ( $images as $i => $im ) : ?>
							<button type="button" data-gal="<?php echo (int) $i; ?>" data-src="<?php echo esc_url( $im['url'] ); ?>" data-w="<?php echo (int) $im['w']; ?>" data-h="<?php echo (int) $im['h']; ?>" data-opaque="<?php echo $im['opaque'] ? '1' : '0'; ?>" aria-current="<?php echo $i ? 'false' : 'true'; ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Show image %d', 'shopkart' ), $i + 1 ) ); ?>"><?php echo sk_img_tag( $im, '', 'pimg', true ); // phpcs:ignore ?></button>
						<?php endforeach; ?>
					</div>
				<?php endif; ?>
			</div>

			<div class="pinfo">
				<div class="brandline">
					<?php if ( $brand ) : ?><a href="<?php echo esc_url( $brand_link ? $brand_link : wc_get_page_permalink( 'shop' ) ); ?>"><?php echo esc_html( $brand ); ?></a><?php endif; ?>
					<span class="stock<?php echo $product->is_in_stock() ? '' : ' out'; ?>"><?php echo $product->is_in_stock() ? esc_html__( 'In stock', 'shopkart' ) : esc_html__( 'Out of stock', 'shopkart' ); ?></span>
				</div>
				<h1 id="h1"><?php echo esc_html( $name ); ?></h1>
				<?php if ( $sub ) : ?><p class="sub"><?php echo esc_html( $sub ); ?></p><?php endif; ?>
				<div class="pprice"><?php echo wp_kses_post( $product->get_price_html() ); ?></div>

				<?php if ( $parsed['features'] ) : ?>
					<ul class="keyfeat">
						<?php foreach ( array_slice( $parsed['features'], 0, 4 ) as $f ) { echo '<li>' . sk_icon( 'check' ) . '<span>' . esc_html( $f['t'] ) . '</span></li>'; } // phpcs:ignore ?>
					</ul>
				<?php elseif ( $parsed['specs'] ) : ?>
					<ul class="keyfeat">
						<?php foreach ( array_slice( $parsed['specs'], 0, 4 ) as $s ) { echo '<li>' . sk_icon( 'check' ) . '<span>' . esc_html( $s[1] ) . '</span></li>'; } // phpcs:ignore ?>
					</ul>
				<?php endif; ?>

				<div class="buy" id="buy">
					<?php woocommerce_template_single_add_to_cart(); ?>
					<button class="icon-btn wish-btn" type="button" data-wish="<?php echo (int) $product->get_id(); ?>" aria-pressed="false" aria-label="<?php echo esc_attr( sprintf( __( 'Save %s to wishlist', 'shopkart' ), $name ) ); ?>"><?php echo sk_icon( 'heart' ); // phpcs:ignore ?></button>
				</div>

				<?php if ( $gw ) : ?>
					<div class="assure">
						<?php if ( isset( $gw['cod'] ) ) : ?><div><?php echo sk_icon( 'cash' ); // phpcs:ignore ?><span><?php esc_html_e( 'Cash on delivery available', 'shopkart' ); ?></span></div><?php endif; ?>
						<?php if ( $online ) : ?><div><?php echo sk_icon( 'card' ); // phpcs:ignore ?><span><?php echo esc_html( sprintf( __( 'Pay by %s', 'shopkart' ), implode( ', ', array_values( $online ) ) ) ); ?></span></div><?php endif; ?>
						<?php $sup = sk_page_link( 'support' ); if ( $sup ) : ?><div><?php echo sk_icon( 'headset' ); // phpcs:ignore ?><span><?php esc_html_e( 'Questions?', 'shopkart' ); ?> <a href="<?php echo esc_url( $sup ); ?>"><u><?php esc_html_e( 'Talk to support', 'shopkart' ); ?></u></a></span></div><?php endif; ?>
					</div>
				<?php endif; ?>

				<div class="acc">
					<?php if ( $parsed['features'] ) : ?>
						<details open><summary><?php esc_html_e( 'Features', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary><div class="in"><ul class="flist">
							<?php foreach ( $parsed['features'] as $f ) { echo '<li>' . sk_icon( 'check' ) . '<span><strong>' . esc_html( $f['t'] ) . '</strong>' . ( ! empty( $f['d'] ) ? ' ' . esc_html( $f['d'] ) : '' ) . '</span></li>'; } // phpcs:ignore ?>
						</ul></div></details>
					<?php endif; ?>
					<?php if ( $parsed['specs'] ) : ?>
						<details<?php echo $parsed['features'] ? '' : ' open'; ?>><summary><?php esc_html_e( 'Specifications', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary><div class="in"><dl class="specs">
							<?php foreach ( $parsed['specs'] as $s ) { echo '<div><dt>' . esc_html( $s[0] ) . '</dt><dd>' . esc_html( $s[1] ) . '</dd></div>'; } // phpcs:ignore ?>
						</dl></div></details>
					<?php endif; ?>
					<?php if ( $parsed['about'] ) : ?>
						<details<?php echo ( $parsed['features'] || $parsed['specs'] ) ? '' : ' open'; ?>><summary><?php esc_html_e( 'About this product', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary><div class="in"><p><?php echo esc_html( $parsed['about'] ); ?></p></div></details>
					<?php endif; ?>
					<?php if ( ! $parsed['features'] && ! $parsed['specs'] && ! $parsed['about'] ) : ?>
						<details open><summary><?php esc_html_e( 'Details', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary><div class="in"><p><?php esc_html_e( 'Full specifications for this product are available on request.', 'shopkart' ); ?></p></div></details>
					<?php endif; ?>
					<?php
					$ship = sk_page_link( 'shipping-delivery' );
					$ret  = sk_page_link( 'returns' );
					if ( $ship || $ret ) :
						?>
						<details><summary><?php esc_html_e( 'Shipping & returns', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary><div class="in"><p>
							<?php if ( $ship ) { echo '<a href="' . esc_url( $ship ) . '"><u>' . esc_html__( 'Shipping & delivery', 'shopkart' ) . '</u></a> '; } ?>
							<?php if ( $ret ) { echo '<a href="' . esc_url( $ret ) . '"><u>' . esc_html__( 'Returns', 'shopkart' ) . '</u></a>'; } ?>
						</p></div></details>
					<?php endif; ?>
				</div>
			</div>
		</div>
	</div>

	<?php
	$related_ids = wc_get_related_products( $product->get_id(), 4 );
	if ( $related_ids ) :
		?>
		<section class="sec-tight" aria-labelledby="rel-h"><div class="wrap">
			<div class="sh"><div><p class="eyebrow"><?php esc_html_e( 'More like this', 'shopkart' ); ?></p><h2 id="rel-h"><?php esc_html_e( 'You might also like', 'shopkart' ); ?></h2></div>
				<?php if ( $cat ) : ?><a class="link-arrow" href="<?php echo esc_url( get_term_link( $cat ) ); ?>"><?php echo esc_html( sprintf( __( 'See all %s', 'shopkart' ), sk_fix( $cat->name ) ) ); ?> <?php echo sk_icon( 'arrow' ); // phpcs:ignore ?></a><?php endif; ?></div>
			<ul class="pgrid"><?php echo sk_cards( $related_ids ); // phpcs:ignore ?></ul>
		</div></section>
		<?php
		$product = wc_get_product( get_the_ID() );
	endif;
	?>

	<?php if ( $product->is_purchasable() && $product->is_in_stock() ) : ?>
		<div class="stickybuy" id="sticky">
			<div><span class="price"><?php echo wp_kses_post( $product->get_price_html() ); ?></span><small><?php echo esc_html( $name ); ?></small></div>
			<?php if ( $product->is_type( 'simple' ) ) : ?>
				<a class="btn btn-ink" href="<?php echo esc_url( $product->add_to_cart_url() ); ?>" rel="nofollow"><?php echo sk_icon( 'bag' ); // phpcs:ignore ?><?php esc_html_e( 'Add to cart', 'shopkart' ); ?></a>
			<?php else : ?>
				<a class="btn btn-ink" href="#buy"><?php esc_html_e( 'Choose options', 'shopkart' ); ?></a>
			<?php endif; ?>
		</div>
	<?php endif; ?>

	<?php
	if ( class_exists( 'WC_Structured_Data' ) && function_exists( 'WC' ) && WC()->structured_data ) {
		WC()->structured_data->generate_product_data();
	}
	do_action( 'woocommerce_after_single_product' );
endwhile;

get_footer();
