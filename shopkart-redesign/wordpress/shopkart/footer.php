<?php
/**
 * Site footer and shared dialogs.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$sk_cats    = sk_categories();
$sk_gw      = sk_enabled_gateways();
$sk_shop    = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/' );
$sk_account = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'myaccount' ) : home_url( '/' );

/** Footer links to pages only when those pages are published. */
$sk_links = function ( $map ) {
	foreach ( $map as $slug => $label ) {
		$url = sk_page_link( $slug );
		if ( $url ) {
			echo '<a href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
		}
	}
};
?>
</main>

<footer class="ftr"><div class="wrap">
	<div class="fgrid">
		<div>
			<a class="logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="shopkart home"><?php echo sk_logo_svg(); // phpcs:ignore ?><span>shop<b>kart</b></span></a>
			<p><?php esc_html_e( 'Earbuds, smartwatches, headphones and power gear from Noise, boAt, JBL and Ambrane.', 'shopkart' ); ?></p>
			<?php if ( $sk_gw ) : ?>
				<div class="paylist" aria-label="<?php esc_attr_e( 'Accepted payments', 'shopkart' ); ?>"><?php foreach ( $sk_gw as $t ) { echo '<span>' . esc_html( $t ) . '</span>'; } ?></div>
			<?php endif; ?>
		</div>
		<nav aria-label="<?php esc_attr_e( 'Shop', 'shopkart' ); ?>"><h2><?php esc_html_e( 'Shop', 'shopkart' ); ?></h2>
			<?php foreach ( $sk_cats as $c ) : ?>
				<?php if ( $c->count ) : ?><a href="<?php echo esc_url( get_term_link( $c ) ); ?>"><?php echo esc_html( $c->name ); ?></a><?php endif; ?>
			<?php endforeach; ?>
			<a href="<?php echo esc_url( $sk_shop ); ?>"><?php esc_html_e( 'All products', 'shopkart' ); ?></a>
		</nav>
		<nav aria-label="<?php esc_attr_e( 'My account', 'shopkart' ); ?>"><h2><?php esc_html_e( 'My account', 'shopkart' ); ?></h2>
			<a href="<?php echo esc_url( $sk_account ); ?>"><?php esc_html_e( 'My account', 'shopkart' ); ?></a>
			<a href="<?php echo esc_url( wc_get_endpoint_url( 'orders', '', $sk_account ) ); ?>"><?php esc_html_e( 'My orders', 'shopkart' ); ?></a>
			<a href="<?php echo esc_url( wc_get_endpoint_url( 'edit-account', '', $sk_account ) ); ?>"><?php esc_html_e( 'My information', 'shopkart' ); ?></a>
			<?php $sk_links( array( 'wishlist' => __( 'Wishlist', 'shopkart' ) ) ); ?>
		</nav>
		<nav aria-label="<?php esc_attr_e( 'Customer service', 'shopkart' ); ?>"><h2><?php esc_html_e( 'Customer service', 'shopkart' ); ?></h2>
			<?php
			$sk_links(
				array(
					'payments'          => __( 'Payments', 'shopkart' ),
					'shipping-delivery' => __( 'Shipping & delivery', 'shopkart' ),
					'returns'           => __( 'Returns', 'shopkart' ),
					'track-order'       => __( 'Track your order', 'shopkart' ),
					'support'           => __( 'Support', 'shopkart' ),
					'contact'           => __( 'Contact us', 'shopkart' ),
				)
			);
			?>
		</nav>
		<nav aria-label="<?php esc_attr_e( 'Company', 'shopkart' ); ?>"><h2><?php esc_html_e( 'Company', 'shopkart' ); ?></h2>
			<?php
			$sk_links(
				array(
					'about'          => __( 'About Shop Kart', 'shopkart' ),
					'faq'            => __( 'FAQ', 'shopkart' ),
					'privacy-policy' => __( 'Privacy policy', 'shopkart' ),
					'terms'          => __( 'Terms of sale', 'shopkart' ),
				)
			);
			?>
		</nav>
	</div>
	<div class="fbase"><span>&copy; <?php echo esc_html( gmdate( 'Y' ) ); ?> Shop-Kart.com. <?php esc_html_e( 'All rights reserved.', 'shopkart' ); ?></span></div>
</div></footer>
</div><!-- #page -->

<div class="scrim" id="scrim"></div>
<div class="srch" id="search" role="dialog" aria-modal="true" aria-label="<?php esc_attr_e( 'Search products', 'shopkart' ); ?>" aria-hidden="true">
	<form class="srch-top" id="searchForm" role="search" method="get" action="<?php echo esc_url( home_url( '/' ) ); ?>">
		<?php echo sk_icon( 'search' ); // phpcs:ignore ?>
		<input id="q" name="s" type="search" placeholder="<?php esc_attr_e( 'Search earbuds, watches, power banks...', 'shopkart' ); ?>" autocomplete="off" enterkeyhint="search" aria-label="<?php esc_attr_e( 'Search products', 'shopkart' ); ?>" role="combobox" aria-expanded="false" aria-controls="qres">
		<input type="hidden" name="post_type" value="product">
		<button class="icon-btn" type="button" data-close aria-label="<?php esc_attr_e( 'Close search', 'shopkart' ); ?>"><?php echo sk_icon( 'close' ); // phpcs:ignore ?></button>
	</form>
	<div class="srch-body" id="qres" role="listbox" aria-label="<?php esc_attr_e( 'Search results', 'shopkart' ); ?>"></div>
</div>

<aside class="drawer right" id="cart" role="dialog" aria-modal="true" aria-labelledby="cartTitle" aria-hidden="true">
	<header><h2 id="cartTitle"><?php esc_html_e( 'Your cart', 'shopkart' ); ?></h2><button class="icon-btn" type="button" data-close aria-label="<?php esc_attr_e( 'Close cart', 'shopkart' ); ?>"><?php echo sk_icon( 'close' ); // phpcs:ignore ?></button></header>
	<div class="widget_shopping_cart_content"><?php woocommerce_mini_cart(); ?></div>
</aside>

<aside class="drawer left" id="menu" role="dialog" aria-modal="true" aria-label="<?php esc_attr_e( 'Menu', 'shopkart' ); ?>" aria-hidden="true">
	<header><a class="logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="shopkart home"><?php echo sk_logo_svg(); // phpcs:ignore ?><span>shop<b>kart</b></span></a><button class="icon-btn" type="button" data-close aria-label="<?php esc_attr_e( 'Close menu', 'shopkart' ); ?>"><?php echo sk_icon( 'close' ); // phpcs:ignore ?></button></header>
	<nav class="drawer-body mnav" aria-label="<?php esc_attr_e( 'Mobile', 'shopkart' ); ?>">
		<?php foreach ( $sk_cats as $c ) : ?>
			<a href="<?php echo esc_url( get_term_link( $c ) ); ?>"><?php echo esc_html( $c->name ); ?><?php echo $c->count ? '' : ' <span class="badge">' . esc_html__( 'Soon', 'shopkart' ) . '</span>'; ?></a>
		<?php endforeach; ?>
		<a href="<?php echo esc_url( $sk_shop ); ?>"><?php esc_html_e( 'All products', 'shopkart' ); ?></a>
		<?php $wl = sk_page_link( 'wishlist' ); if ( $wl ) { echo '<a href="' . esc_url( $wl ) . '">' . esc_html__( 'Wishlist', 'shopkart' ) . '</a>'; } ?>
		<a href="<?php echo esc_url( $sk_account ); ?>"><?php esc_html_e( 'My account', 'shopkart' ); ?></a>
		<?php
		$sk_links(
			array(
				'track-order' => __( 'Track order', 'shopkart' ),
				'support'     => __( 'Support', 'shopkart' ),
				'contact'     => __( 'Contact us', 'shopkart' ),
			)
		);
		?>
	</nav>
</aside>

<div class="modal" id="qv" role="dialog" aria-modal="true" aria-label="<?php esc_attr_e( 'Quick view', 'shopkart' ); ?>" aria-hidden="true"><div class="modal-box"><button class="icon-btn modal-x" type="button" data-close aria-label="<?php esc_attr_e( 'Close quick view', 'shopkart' ); ?>"><?php echo sk_icon( 'close' ); // phpcs:ignore ?></button><div id="qvBody"></div></div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<?php wp_footer(); ?>
</body>
</html>
