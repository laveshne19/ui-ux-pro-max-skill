<?php
/**
 * Shop, category, brand and product search listings.
 *
 * @package shopkart
 */

defined( 'ABSPATH' ) || exit;

get_header();

global $wp_query;

$obj       = get_queried_object();
$is_cat    = is_tax( 'product_cat' );
$is_brand  = is_tax( 'product_brand' );
$is_search = is_search();
$shop_url  = wc_get_page_permalink( 'shop' );
$found     = (int) $wp_query->found_posts;
$paged     = max( 1, (int) get_query_var( 'paged' ) );
$per_page  = (int) $wp_query->get( 'posts_per_page' );

if ( $is_search ) {
	$title = sprintf( /* translators: %s search words */ __( 'Results for “%s”', 'shopkart' ), get_search_query() );
	$lede  = sprintf( _n( '%d product found.', '%d products found.', $found, 'shopkart' ), $found );
} elseif ( ( $is_cat || $is_brand ) && $obj ) {
	$title = sk_fix( $obj->name );
	$lede  = $obj->description ? wp_strip_all_tags( $obj->description ) : sprintf( _n( '%d product.', '%d products.', $found, 'shopkart' ), $found );
} else {
	$title = __( 'All gadgets', 'shopkart' );
	$lede  = sprintf( __( '%d products. Filter by category, brand and price.', 'shopkart' ), $found );
}

$crumbs = array( array( __( 'Home', 'shopkart' ), home_url( '/' ) ) );
if ( $is_cat || $is_brand || $is_search ) {
	$crumbs[] = array( __( 'Shop', 'shopkart' ), $shop_url );
}
$crumbs[] = array( $is_search ? __( 'Search', 'shopkart' ) : ( ( $is_cat || $is_brand ) && $obj ? sk_fix( $obj->name ) : __( 'All products', 'shopkart' ) ), '' );
sk_breadcrumbs( $crumbs );

$rep = ( $is_cat && $obj && $obj->count ) ? sk_rep_product( $obj ) : null;

if ( $is_cat && $obj ) :
	?>
	<div class="wrap"><div class="cat-hero on-ink">
		<?php
		if ( $rep ) {
			$ri = sk_primary_image( $rep );
			echo '<img src="' . esc_url( $ri['url'] ) . '" width="' . (int) $ri['w'] . '" height="' . (int) $ri['h'] . '" alt="" decoding="async">';
		}
		?>
		<p class="eyebrow"><?php esc_html_e( 'Category', 'shopkart' ); ?></p>
		<h1 id="h1"><?php echo esc_html( $title ); ?></h1>
		<p><?php echo esc_html( $lede ); ?></p>
	</div></div>
<?php else : ?>
	<div class="wrap page-head"><p class="eyebrow"><?php echo $is_brand ? esc_html__( 'Brand', 'shopkart' ) : esc_html__( 'Shop', 'shopkart' ); ?></p><h1 id="h1"><?php echo esc_html( $title ); ?></h1><p class="lede"><?php echo esc_html( $lede ); ?></p></div>
<?php endif; ?>

<div class="wrap sec-tight">
	<?php wc_print_notices(); ?>
	<?php if ( have_posts() || ( function_exists( 'is_filtered' ) && is_filtered() ) ) : ?>
	<div class="shop">
		<aside class="filters" id="filters" aria-label="<?php esc_attr_e( 'Filters', 'shopkart' ); ?>">
			<div class="filters-head"><strong><?php esc_html_e( 'Filters', 'shopkart' ); ?></strong><button class="icon-btn" type="button" data-close-filters aria-label="<?php esc_attr_e( 'Close filters', 'shopkart' ); ?>"><?php echo sk_icon( 'close' ); // phpcs:ignore ?></button></div>
			<details class="fgroup" open><summary><?php esc_html_e( 'Category', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary>
				<a class="fopt<?php echo ( ! $is_cat ) ? ' on' : ''; ?>" href="<?php echo esc_url( $shop_url ); ?>"><span><?php esc_html_e( 'All categories', 'shopkart' ); ?></span></a>
				<?php foreach ( sk_categories() as $c ) : ?>
					<a class="fopt<?php echo ( $is_cat && $obj && (int) $obj->term_id === (int) $c->term_id ) ? ' on' : ''; ?><?php echo $c->count ? '' : ' soon'; ?>" href="<?php echo esc_url( get_term_link( $c ) ); ?>"><span><?php echo esc_html( $c->name ); ?></span><span><?php echo $c->count ? (int) $c->count : esc_html__( 'Soon', 'shopkart' ); ?></span></a>
				<?php endforeach; ?>
			</details>
			<?php $brands = sk_brands(); if ( $brands ) : ?>
			<details class="fgroup" open><summary><?php esc_html_e( 'Brand', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary>
				<?php foreach ( $brands as $b ) : ?>
					<a class="fopt<?php echo ( $is_brand && $obj && (int) $obj->term_id === (int) $b->term_id ) ? ' on' : ''; ?>" href="<?php echo esc_url( get_term_link( $b ) ); ?>"><span><?php echo esc_html( sk_fix( $b->name ) ); ?></span><span><?php echo (int) $b->count; ?></span></a>
				<?php endforeach; ?>
			</details>
			<?php endif; ?>
			<details class="fgroup" open><summary><?php esc_html_e( 'Price', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></summary>
				<form method="get" action="<?php echo esc_url( ( $is_cat || $is_brand ) && $obj ? get_term_link( $obj ) : $shop_url ); ?>">
					<?php
					foreach ( array( 'orderby', 's', 'post_type' ) as $keep ) {
						if ( isset( $_GET[ $keep ] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
							echo '<input type="hidden" name="' . esc_attr( $keep ) . '" value="' . esc_attr( sanitize_text_field( wp_unslash( $_GET[ $keep ] ) ) ) . '">'; // phpcs:ignore
						}
					}
					$min = isset( $_GET['min_price'] ) ? absint( $_GET['min_price'] ) : ''; // phpcs:ignore
					$max = isset( $_GET['max_price'] ) ? absint( $_GET['max_price'] ) : ''; // phpcs:ignore
					?>
					<div class="range"><label class="sr" for="pmin"><?php esc_html_e( 'Minimum price', 'shopkart' ); ?></label><input id="pmin" name="min_price" type="number" inputmode="numeric" min="0" placeholder="<?php esc_attr_e( 'Min ₹', 'shopkart' ); ?>" value="<?php echo esc_attr( $min ); ?>"><span aria-hidden="true">to</span><label class="sr" for="pmax"><?php esc_html_e( 'Maximum price', 'shopkart' ); ?></label><input id="pmax" name="max_price" type="number" inputmode="numeric" min="0" placeholder="<?php esc_attr_e( 'Max ₹', 'shopkart' ); ?>" value="<?php echo esc_attr( $max ); ?>"></div>
					<button class="btn btn-ink btn-sm btn-block" style="margin-top:10px" type="submit"><?php esc_html_e( 'Apply price', 'shopkart' ); ?></button>
				</form>
			</details>
			<div class="fgroup"><a class="btn btn-line btn-sm btn-block" href="<?php echo esc_url( ( $is_cat || $is_brand ) && $obj ? get_term_link( $obj ) : $shop_url ); ?>"><?php esc_html_e( 'Clear filters', 'shopkart' ); ?></a></div>
			<div class="filters-foot"><button class="btn btn-ink btn-block" type="button" data-close-filters><?php esc_html_e( 'Show results', 'shopkart' ); ?></button></div>
		</aside>

		<div>
			<div class="tools">
				<p class="count" role="status">
					<?php
					$first = ( $paged - 1 ) * $per_page + 1;
					$last  = min( $found, $paged * $per_page );
					echo $found ? esc_html( sprintf( __( 'Showing %1$d to %2$d of %3$d products', 'shopkart' ), $first, $last, $found ) ) : esc_html__( 'No products', 'shopkart' );
					?>
				</p>
				<div class="tools-r">
					<button class="btn btn-line btn-sm filter-btn" type="button" data-open-filters><?php echo sk_icon( 'sliders' ); // phpcs:ignore ?><?php esc_html_e( 'Filters', 'shopkart' ); ?></button>
					<form class="sort-form" method="get" action="">
						<?php
						foreach ( array( 'min_price', 'max_price', 's', 'post_type' ) as $keep ) {
							if ( isset( $_GET[ $keep ] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
								echo '<input type="hidden" name="' . esc_attr( $keep ) . '" value="' . esc_attr( sanitize_text_field( wp_unslash( $_GET[ $keep ] ) ) ) . '">'; // phpcs:ignore
							}
						}
						$cur = isset( $_GET['orderby'] ) ? sanitize_text_field( wp_unslash( $_GET['orderby'] ) ) : 'menu_order'; // phpcs:ignore
						$opts = array(
							'menu_order' => __( 'Featured', 'shopkart' ),
							'date'       => __( 'Newest', 'shopkart' ),
							'price'      => __( 'Price: low to high', 'shopkart' ),
							'price-desc' => __( 'Price: high to low', 'shopkart' ),
						);
						?>
						<label class="sr" for="sort"><?php esc_html_e( 'Sort by', 'shopkart' ); ?></label>
						<select class="select" id="sort" name="orderby" data-autosubmit>
							<?php foreach ( $opts as $v => $l ) { echo '<option value="' . esc_attr( $v ) . '"' . selected( $cur, $v, false ) . '>' . esc_html( $l ) . '</option>'; } ?>
						</select>
						<noscript><button class="btn btn-line btn-sm" type="submit"><?php esc_html_e( 'Sort', 'shopkart' ); ?></button></noscript>
					</form>
				</div>
			</div>

			<?php if ( $min || $max ) : ?>
				<div class="active-filters" role="group" aria-label="<?php esc_attr_e( 'Active filters', 'shopkart' ); ?>">
					<a class="af" href="<?php echo esc_url( remove_query_arg( array( 'min_price', 'max_price', 'paged' ) ) ); ?>"><?php echo esc_html( ( $min ? '₹' . number_format_i18n( $min ) : __( 'Any', 'shopkart' ) ) . ' ' . __( 'to', 'shopkart' ) . ' ' . ( $max ? '₹' . number_format_i18n( $max ) : __( 'any', 'shopkart' ) ) ); ?><?php echo sk_icon( 'close' ); // phpcs:ignore ?><span class="sr"> <?php esc_html_e( 'remove filter', 'shopkart' ); ?></span></a>
				</div>
			<?php endif; ?>

			<?php if ( have_posts() ) : ?>
				<h2 class="sr"><?php esc_html_e( 'Products', 'shopkart' ); ?></h2>
				<ul class="pgrid" id="grid">
					<?php
					$i = 0;
					while ( have_posts() ) {
						the_post();
						$p = wc_get_product( get_the_ID() );
						if ( $p ) {
							global $product;
							$product = $p;
							echo sk_card( $p, $i < 4 ); // phpcs:ignore
							$i++;
						}
					}
					wp_reset_postdata();
					?>
				</ul>
				<?php
				the_posts_pagination(
					array(
						'mid_size'           => 1,
						'prev_text'          => __( 'Previous', 'shopkart' ),
						'next_text'          => __( 'Next', 'shopkart' ),
						'screen_reader_text' => __( 'Products navigation', 'shopkart' ),
					)
				);
				?>
			<?php else : ?>
				<div class="empty"><?php echo sk_icon( 'search' ); // phpcs:ignore ?><h2><?php esc_html_e( 'No products match', 'shopkart' ); ?></h2><p><?php esc_html_e( 'Try removing a filter or searching for something else.', 'shopkart' ); ?></p><a class="btn btn-ink" href="<?php echo esc_url( $shop_url ); ?>"><?php esc_html_e( 'See all products', 'shopkart' ); ?></a></div>
			<?php endif; ?>
		</div>
	</div>
	<?php else : ?>
		<div class="empty">
			<?php echo sk_icon( 'box' ); // phpcs:ignore ?>
			<h2><?php echo esc_html( sprintf( __( '%s are coming soon', 'shopkart' ), $title ) ); ?></h2>
			<p><?php esc_html_e( 'We are adding this range to Shop Kart. Have a look at what is already here.', 'shopkart' ); ?></p>
			<a class="btn btn-ink" href="<?php echo esc_url( $shop_url ); ?>"><?php esc_html_e( 'Browse all products', 'shopkart' ); ?></a>
		</div>
	<?php endif; ?>
</div>

<?php
get_footer();
